from __future__ import annotations

from typing import List
import numpy as np

from app.core.stiffness_engine import build_stiffness_matrices
from app.schemas.structural import StabilityAnalyzeResponse, StructuralModel


def analyze_stability(model: StructuralModel) -> StabilityAnalyzeResponse:
    K_global, K_reduced, free_dofs, _, _, _ = build_stiffness_matrices(model)
    total_dofs = K_global.shape[0]
    n_free = len(free_dofs)

    if n_free == 0:
        return StabilityAnalyzeResponse(
            free_dofs=0,
            rank=0,
            nullity=0,
            is_stable=True,
            singular_values=[],
            null_space_modes=[],
            message="All degrees of freedom are constrained by supports.",
        )

    _, s_vals, vt = np.linalg.svd(K_reduced, full_matrices=True)
    sigma_max = float(s_vals[0]) if len(s_vals) > 0 else 0.0

    if sigma_max <= 1e-12:
        rank = 0
    else:
        tol = max(n_free * np.finfo(np.float64).eps * sigma_max, 1e-7 * sigma_max)
        rank = int(np.sum(s_vals > tol))

    nullity = n_free - rank
    is_stable = nullity == 0

    null_space_modes: List[List[float]] = []
    if nullity > 0:
        # Last `nullity` rows of Vt correspond to null space basis vectors
        for k in range(rank, n_free):
            mode_reduced = vt[k]
            max_abs = float(np.max(np.abs(mode_reduced)))
            if max_abs > 1e-12:
                mode_reduced = mode_reduced / max_abs
            full_mode = np.zeros(total_dofs, dtype=np.float64)
            for idx_local, dof_global in enumerate(free_dofs):
                full_mode[dof_global] = float(mode_reduced[idx_local])
            null_space_modes.append(full_mode.tolist())

    if is_stable:
        message = (
            f"Structure is kinematically stable: Rank(K_red) = {rank} equals "
            f"free DOFs n = {n_free} (Nullity = 0)."
        )
    else:
        message = (
            f"Structural mechanism detected: Rank(K_red) = {rank} < {n_free} free DOFs "
            f"(Nullity = {nullity}). Zero-stiffness deformation mode(s) exist."
        )

    return StabilityAnalyzeResponse(
        free_dofs=n_free,
        rank=rank,
        nullity=nullity,
        is_stable=is_stable,
        singular_values=[float(v) for v in s_vals],
        null_space_modes=null_space_modes,
        message=message,
    )
