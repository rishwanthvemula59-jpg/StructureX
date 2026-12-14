from __future__ import annotations

import math
import time
from typing import Dict, List, Optional, Tuple
import numpy as np
from scipy.linalg import lu_factor, lu_solve

from app.core.rank_engine import analyze_stability
from app.core.stiffness_engine import build_stiffness_matrices
from app.core.validation import validate_model
from app.schemas.structural import (
    MemberForceResult,
    SolverComparisonItem,
    SolverComparisonResponse,
    StaticAnalysisResponse,
    StructuralModel,
)


def assemble_force_vector(model: StructuralModel, node_index: Dict[str, int]) -> np.ndarray:
    total_dofs = 2 * len(model.nodes)
    F = np.zeros(total_dofs, dtype=np.float64)

    for idx, node in enumerate(model.nodes):
        F[2 * idx] += node.force.fx
        F[2 * idx + 1] += node.force.fy

    if model.load_case and abs(model.load_case.vehicle_load) > 0:
        lc = model.load_case
        deck_nodes = [n for n in model.nodes if n.id in set(lc.deck_node_ids)]
        if not deck_nodes:
            # Fallback: use nodes with minimum y (bottom chord)
            min_y = min(n.y for n in model.nodes)
            deck_nodes = [n for n in model.nodes if abs(n.y - min_y) < 1e-6]

        deck_nodes.sort(key=lambda n: n.x)
        if len(deck_nodes) == 1:
            idx = node_index[deck_nodes[0].id]
            F[2 * idx + 1] -= lc.vehicle_load
        elif len(deck_nodes) >= 2:
            x_pos = lc.vehicle_position
            if x_pos <= deck_nodes[0].x:
                idx = node_index[deck_nodes[0].id]
                F[2 * idx + 1] -= lc.vehicle_load
            elif x_pos >= deck_nodes[-1].x:
                idx = node_index[deck_nodes[-1].id]
                F[2 * idx + 1] -= lc.vehicle_load
            else:
                for i in range(len(deck_nodes) - 1):
                    n_left = deck_nodes[i]
                    n_right = deck_nodes[i + 1]
                    if n_left.x <= x_pos <= n_right.x:
                        span = n_right.x - n_left.x
                        if span > 1e-9:
                            t = (x_pos - n_left.x) / span
                            F[2 * node_index[n_left.id] + 1] -= lc.vehicle_load * (1.0 - t)
                            F[2 * node_index[n_right.id] + 1] -= lc.vehicle_load * t
                        else:
                            F[2 * node_index[n_left.id] + 1] -= lc.vehicle_load
                        break

    return F


def gaussian_elimination_partial_pivot(A: np.ndarray, b: np.ndarray) -> np.ndarray:
    n = len(b)
    M = A.astype(np.float64).copy()
    rhs = b.astype(np.float64).copy()

    for k in range(n):
        pivot_row = k + int(np.argmax(np.abs(M[k:, k])))
        if abs(M[pivot_row, k]) < 1e-14:
            raise ValueError("Matrix is numerically singular during Gaussian elimination.")
        if pivot_row != k:
            M[[k, pivot_row]] = M[[pivot_row, k]]
            rhs[[k, pivot_row]] = rhs[[pivot_row, k]]

        for i in range(k + 1, n):
            factor = M[i, k] / M[k, k]
            M[i, k:] -= factor * M[k, k:]
            rhs[i] -= factor * rhs[k]

    x = np.zeros(n, dtype=np.float64)
    for i in range(n - 1, -1, -1):
        x[i] = (rhs[i] - np.dot(M[i, i + 1 :], x[i + 1 :])) / M[i, i]
    return x


def iterative_jacobi(
    A: np.ndarray, b: np.ndarray, max_iter: int = 500, tol: float = 1e-8
) -> Tuple[np.ndarray, bool, List[float]]:
    n = len(b)
    D = np.diag(A)
    if np.any(np.abs(D) < 1e-14):
        return np.zeros(n), False, []
    R = A - np.diagflat(D)
    x = np.zeros(n, dtype=np.float64)
    b_norm = float(np.linalg.norm(b)) or 1.0
    history: List[float] = []

    for _ in range(max_iter):
        x_new = (b - R @ x) / D
        res = float(np.linalg.norm(b - A @ x_new)) / b_norm
        history.append(res)
        if not math.isfinite(res) or res > 1e12:
            return x_new, False, history
        if res < tol:
            return x_new, True, history
        x = x_new

    return x, False, history


def iterative_gauss_seidel(
    A: np.ndarray, b: np.ndarray, max_iter: int = 500, tol: float = 1e-8
) -> Tuple[np.ndarray, bool, List[float]]:
    n = len(b)
    if np.any(np.abs(np.diag(A)) < 1e-14):
        return np.zeros(n), False, []
    x = np.zeros(n, dtype=np.float64)
    b_norm = float(np.linalg.norm(b)) or 1.0
    history: List[float] = []

    for _ in range(max_iter):
        for i in range(n):
            s1 = np.dot(A[i, :i], x[:i])
            s2 = np.dot(A[i, i + 1 :], x[i + 1 :])
            x[i] = (b[i] - s1 - s2) / A[i, i]
        res = float(np.linalg.norm(b - A @ x)) / b_norm
        history.append(res)
        if not math.isfinite(res) or res > 1e12:
            return x, False, history
        if res < tol:
            return x, True, history

    return x, False, history


def solve_static(model: StructuralModel, solver: str = "numpy") -> StaticAnalysisResponse:
    node_map, mat_map = validate_model(model)
    K_global, K_reduced, free_dofs, restricted_dofs, _, node_index = build_stiffness_matrices(model)
    F_global = assemble_force_vector(model, node_index)

    stability = analyze_stability(model)
    if not stability.is_stable:
        return StaticAnalysisResponse(
            is_solvable=False,
            solver_used=solver,
            execution_time_ms=0.0,
            displacements={n.id: [0.0, 0.0] for n in model.nodes},
            max_displacement=0.0,
            reactions={n.id: [0.0, 0.0] for n in model.nodes},
            member_forces=[],
            residual_norm=0.0,
            applied_force_vector=F_global.tolist(),
            message=f"Static analysis halted: {stability.message}",
        )

    n_free = len(free_dofs)
    U_global = np.zeros(2 * len(model.nodes), dtype=np.float64)
    residual_norm = 0.0

    t0 = time.perf_counter()
    if n_free > 0:
        F_red = F_global[free_dofs]
        if solver == "gaussian":
            U_red = gaussian_elimination_partial_pivot(K_reduced, F_red)
        elif solver == "lu":
            lu, piv = lu_factor(K_reduced)
            U_red = lu_solve((lu, piv), F_red)
        else:
            solver = "numpy"
            U_red = np.linalg.solve(K_reduced, F_red)

        for idx_local, dof_global in enumerate(free_dofs):
            U_global[dof_global] = float(U_red[idx_local])

        residual_norm = float(np.linalg.norm(F_red - K_reduced @ U_red))

    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    # Support reactions: R = K_global @ U_global - F_global
    R_global = K_global @ U_global - F_global
    displacements: Dict[str, List[float]] = {}
    reactions: Dict[str, List[float]] = {}
    max_disp = 0.0

    for idx, node in enumerate(model.nodes):
        ux = float(U_global[2 * idx])
        uy = float(U_global[2 * idx + 1])
        displacements[node.id] = [ux, uy]
        max_disp = max(max_disp, math.hypot(ux, uy))

        rx = float(R_global[2 * idx]) if (2 * idx) in restricted_dofs else 0.0
        ry = float(R_global[2 * idx + 1]) if (2 * idx + 1) in restricted_dofs else 0.0
        reactions[node.id] = [rx, ry]

    member_forces: List[MemberForceResult] = []
    for m in model.members:
        if not m.enabled:
            continue
        n1 = node_map[m.start_node_id]
        n2 = node_map[m.end_node_id]
        mat = mat_map[m.material_id]
        dx = n2.x - n1.x
        dy = n2.y - n1.y
        L = math.hypot(dx, dy)
        c = dx / L
        s = dy / L

        i1 = node_index[m.start_node_id]
        i2 = node_index[m.end_node_id]
        u_elem = np.array(
            [
                U_global[2 * i1],
                U_global[2 * i1 + 1],
                U_global[2 * i2],
                U_global[2 * i2 + 1],
            ],
            dtype=np.float64,
        )
        axial_force = float(((mat.youngs_modulus * m.area) / L) * np.dot([-c, -s, c, s], u_elem))
        axial_stress = axial_force / m.area

        if abs(axial_force) < 1e-3:
            state = "neutral"
        elif axial_force > 0:
            state = "tension"
        else:
            state = "compression"

        member_forces.append(
            MemberForceResult(
                member_id=m.id,
                axial_force=axial_force,
                axial_stress=axial_stress,
                state=state,
            )
        )

    return StaticAnalysisResponse(
        is_solvable=True,
        solver_used=solver,
        execution_time_ms=elapsed_ms,
        displacements=displacements,
        max_displacement=max_disp,
        reactions=reactions,
        member_forces=member_forces,
        residual_norm=residual_norm,
        applied_force_vector=F_global.tolist(),
        message=f"Static equilibrium solved via {solver} with residual ||F - KU|| = {residual_norm:.3e}.",
    )


def compare_solvers(model: StructuralModel) -> SolverComparisonResponse:
    validate_model(model)
    _, K_reduced, free_dofs, _, _, node_index = build_stiffness_matrices(model)
    F_global = assemble_force_vector(model, node_index)

    stability = analyze_stability(model)
    if not stability.is_stable or len(free_dofs) == 0:
        return SolverComparisonResponse(
            is_solvable=False,
            results=[],
            message=stability.message,
        )

    F_red = F_global[free_dofs]
    results: List[SolverComparisonItem] = []

    for name in ("numpy", "gaussian", "lu"):
        t0 = time.perf_counter()
        try:
            if name == "numpy":
                u = np.linalg.solve(K_reduced, F_red)
            elif name == "gaussian":
                u = gaussian_elimination_partial_pivot(K_reduced, F_red)
            else:
                lu, piv = lu_factor(K_reduced)
                u = lu_solve((lu, piv), F_red)
            elapsed = (time.perf_counter() - t0) * 1000.0
            res = float(np.linalg.norm(F_red - K_reduced @ u))
            results.append(
                SolverComparisonItem(
                    solver=name,
                    converged=True,
                    execution_time_ms=elapsed,
                    residual_norm=res,
                )
            )
        except Exception as exc:
            results.append(
                SolverComparisonItem(
                    solver=name,
                    converged=False,
                    execution_time_ms=(time.perf_counter() - t0) * 1000.0,
                    error=str(exc),
                )
            )

    # Iterative methods
    for name, fn in (("jacobi", iterative_jacobi), ("gauss_seidel", iterative_gauss_seidel)):
        t0 = time.perf_counter()
        u, converged, hist = fn(K_reduced, F_red)
        elapsed = (time.perf_counter() - t0) * 1000.0
        res = float(np.linalg.norm(F_red - K_reduced @ u)) if converged else None
        results.append(
            SolverComparisonItem(
                solver=name,
                converged=converged,
                execution_time_ms=elapsed,
                residual_norm=res,
                iterations=len(hist),
                convergence_history=hist[:100],
                error=None if converged else "Did not converge within 500 iterations (matrix not diagonally dominant).",
            )
        )

    return SolverComparisonResponse(
        is_solvable=True,
        results=results,
        message="Solver comparison completed.",
    )
