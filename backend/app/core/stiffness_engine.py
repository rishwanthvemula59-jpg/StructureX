from __future__ import annotations

import math
from typing import Dict, List, Tuple
import numpy as np

from app.core.constraint_engine import get_dof_partition
from app.core.validation import validate_model
from app.schemas.structural import (
    ElementMatrixInfo,
    MatricesAssembleResponse,
    StructuralModel,
)


def build_stiffness_matrices(
    model: StructuralModel,
) -> Tuple[np.ndarray, np.ndarray, List[int], List[int], List[ElementMatrixInfo], Dict[str, int]]:
    node_map, mat_map = validate_model(model)
    node_index: Dict[str, int] = {n.id: idx for idx, n in enumerate(model.nodes)}
    total_dofs = 2 * len(model.nodes)
    K_global = np.zeros((total_dofs, total_dofs), dtype=np.float64)
    element_infos: List[ElementMatrixInfo] = []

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
        angle_deg = math.degrees(math.atan2(dy, dx))

        k_axial = (m.area * mat.youngs_modulus) / L
        k_local = k_axial * np.array(
            [
                [c * c, c * s, -c * c, -c * s],
                [c * s, s * s, -c * s, -s * s],
                [-c * c, -c * s, c * c, c * s],
                [-c * s, -s * s, c * s, s * s],
            ],
            dtype=np.float64,
        )

        i1 = node_index[m.start_node_id]
        i2 = node_index[m.end_node_id]
        dof_map = [2 * i1, 2 * i1 + 1, 2 * i2, 2 * i2 + 1]

        for r_local, r_global in enumerate(dof_map):
            for c_local, c_global in enumerate(dof_map):
                K_global[r_global, c_global] += k_local[r_local, c_local]

        element_infos.append(
            ElementMatrixInfo(
                member_id=m.id,
                length=L,
                angle_deg=angle_deg,
                axial_stiffness=k_axial,
                local_matrix=k_local.tolist(),
                global_dof_map=dof_map,
            )
        )

    free_dofs, restricted_dofs, _ = get_dof_partition(model)
    if free_dofs:
        K_reduced = K_global[np.ix_(free_dofs, free_dofs)]
    else:
        K_reduced = np.zeros((0, 0), dtype=np.float64)

    return K_global, K_reduced, free_dofs, restricted_dofs, element_infos, node_index


def assemble_matrices(model: StructuralModel) -> MatricesAssembleResponse:
    K_global, K_reduced, free_dofs, _, element_infos, _ = build_stiffness_matrices(model)
    total_dofs = K_global.shape[0]
    n_free = len(free_dofs)

    det_val = None
    cond_val = None
    is_singular = True

    if n_free > 0:
        s_vals = np.linalg.svd(K_reduced, compute_uv=False)
        sigma_max = float(s_vals[0]) if len(s_vals) > 0 else 0.0
        tol = max(n_free, 1) * np.finfo(np.float64).eps * sigma_max if sigma_max > 0 else 1e-12
        rank = int(np.sum(s_vals > max(tol, 1e-6 * sigma_max))) if sigma_max > 0 else 0
        is_singular = rank < n_free

        if not is_singular and s_vals[-1] > 0:
            cond_val = float(sigma_max / s_vals[-1])
        else:
            cond_val = None

        if n_free <= 12:
            det_val = float(np.linalg.det(K_reduced))
    else:
        is_singular = False

    return MatricesAssembleResponse(
        total_dofs=total_dofs,
        free_dofs=n_free,
        free_dof_indices=free_dofs,
        global_stiffness=K_global.tolist(),
        reduced_stiffness=K_reduced.tolist(),
        element_matrices=element_infos,
        reduced_determinant=det_val,
        condition_number=cond_val,
        is_singular=is_singular,
    )
