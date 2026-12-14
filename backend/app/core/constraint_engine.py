from __future__ import annotations

from typing import List, Tuple
from app.core.validation import validate_model
from app.schemas.structural import (
    NodeDofInfo,
    StructuralModel,
    SupportType,
    SupportsAnalyzeResponse,
)


def get_dof_partition(model: StructuralModel) -> Tuple[List[int], List[int], List[NodeDofInfo]]:
    """Return (free_dof_indices, restricted_dof_indices, node_details)."""
    free_dofs: List[int] = []
    restricted_dofs: List[int] = []
    node_details: List[NodeDofInfo] = []

    for idx, node in enumerate(model.nodes):
        dof_x = 2 * idx
        dof_y = 2 * idx + 1

        if node.support == SupportType.PIN:
            r_dofs = [dof_x, dof_y]
            f_dofs = []
            avail_basis = []
            restr_basis = [[1.0, 0.0], [0.0, 1.0]]
        elif node.support == SupportType.ROLLER:
            # Horizontal-surface roller restricts vertical translation (y)
            r_dofs = [dof_y]
            f_dofs = [dof_x]
            avail_basis = [[1.0, 0.0]]
            restr_basis = [[0.0, 1.0]]
        else:
            r_dofs = []
            f_dofs = [dof_x, dof_y]
            avail_basis = [[1.0, 0.0], [0.0, 1.0]]
            restr_basis = []

        restricted_dofs.extend(r_dofs)
        free_dofs.extend(f_dofs)
        node_details.append(
            NodeDofInfo(
                node_id=node.id,
                support=node.support,
                restricted_dofs=r_dofs,
                free_dofs=f_dofs,
                available_basis=avail_basis,
                restricted_basis=restr_basis,
            )
        )

    return free_dofs, restricted_dofs, node_details


def analyze_supports(model: StructuralModel) -> SupportsAnalyzeResponse:
    validate_model(model)
    free_dofs, restricted_dofs, node_details = get_dof_partition(model)
    total_dofs = 2 * len(model.nodes)

    return SupportsAnalyzeResponse(
        total_dofs=total_dofs,
        restricted_dof_count=len(restricted_dofs),
        free_dof_count=len(free_dofs),
        free_dof_indices=free_dofs,
        restricted_dof_indices=restricted_dofs,
        node_details=node_details,
    )
