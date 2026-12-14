from __future__ import annotations

import math
from typing import Dict, List
import numpy as np
from scipy.linalg import eigh

from app.core.rank_engine import analyze_stability
from app.core.stiffness_engine import build_stiffness_matrices
from app.core.validation import validate_model
from app.schemas.structural import (
    ModalAnalysisResponse,
    StructuralModel,
    VibrationMode,
)


def solve_modal(model: StructuralModel, num_modes: int = 3) -> ModalAnalysisResponse:
    node_map, mat_map = validate_model(model)
    K_global, K_reduced, free_dofs, _, _, node_index = build_stiffness_matrices(model)

    stability = analyze_stability(model)
    if not stability.is_stable:
        return ModalAnalysisResponse(
            is_solvable=False,
            modes=[],
            mass_matrix_diagonal=[],
            message=f"Modal analysis halted: {stability.message}",
        )

    n_free = len(free_dofs)
    if n_free == 0:
        return ModalAnalysisResponse(
            is_solvable=False,
            modes=[],
            mass_matrix_diagonal=[],
            message="No free degrees of freedom available for modal analysis.",
        )

    total_dofs = 2 * len(model.nodes)
    M_diag = np.zeros(total_dofs, dtype=np.float64)

    # Lumped mass from enabled structural members
    for m in model.members:
        if not m.enabled:
            continue
        n1 = node_map[m.start_node_id]
        n2 = node_map[m.end_node_id]
        mat = mat_map[m.material_id]
        L = math.hypot(n2.x - n1.x, n2.y - n1.y)
        half_mass = 0.5 * mat.density * m.area * L

        i1 = node_index[m.start_node_id]
        i2 = node_index[m.end_node_id]
        M_diag[2 * i1] += half_mass
        M_diag[2 * i1 + 1] += half_mass
        M_diag[2 * i2] += half_mass
        M_diag[2 * i2 + 1] += half_mass

    # Additional nodal mass
    for idx, node in enumerate(model.nodes):
        if node.additional_mass > 0:
            M_diag[2 * idx] += node.additional_mass
            M_diag[2 * idx + 1] += node.additional_mass

    M_red_diag = M_diag[free_dofs]
    # Guard against zero-mass free DOFs
    M_red_diag = np.where(M_red_diag < 1e-6, 1e-6, M_red_diag)
    M_reduced = np.diag(M_red_diag)

    eigenvalues, eigenvectors = eigh(K_reduced, M_reduced)

    modes: List[VibrationMode] = []
    mode_counter = 0
    for idx_val, lam in enumerate(eigenvalues):
        if lam <= 1e-6:
            continue
        mode_counter += 1
        omega = math.sqrt(float(lam))
        freq_hz = omega / (2.0 * math.pi)

        vec_red = eigenvectors[:, idx_val]
        max_abs = float(np.max(np.abs(vec_red)))
        if max_abs > 1e-12:
            vec_red = vec_red / max_abs

        full_vec = np.zeros(total_dofs, dtype=np.float64)
        for idx_local, dof_global in enumerate(free_dofs):
            full_vec[dof_global] = float(vec_red[idx_local])

        eig_dict: Dict[str, List[float]] = {}
        for n_idx, node in enumerate(model.nodes):
            eig_dict[node.id] = [float(full_vec[2 * n_idx]), float(full_vec[2 * n_idx + 1])]

        modes.append(
            VibrationMode(
                mode_number=mode_counter,
                eigenvalue=float(lam),
                angular_frequency=omega,
                frequency_hz=freq_hz,
                eigenvector=eig_dict,
            )
        )
        if mode_counter >= num_modes:
            break

    return ModalAnalysisResponse(
        is_solvable=True,
        modes=modes,
        mass_matrix_diagonal=M_red_diag.tolist(),
        message=f"Computed {len(modes)} vibration mode(s) via generalized eigenvalue solver.",
    )
