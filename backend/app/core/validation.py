from __future__ import annotations

import math
from typing import Dict, Tuple
from app.schemas.structural import Material, Member, Node, StructuralModel


class StructuralValidationError(ValueError):
    """Raised when structural model inputs are mathematically or physically invalid."""


def validate_model(model: StructuralModel) -> Tuple[Dict[str, Node], Dict[str, Material]]:
    if not model.nodes:
        raise StructuralValidationError("Structural model must contain at least one node.")

    node_map: Dict[str, Node] = {}
    for node in model.nodes:
        if node.id in node_map:
            raise StructuralValidationError(f"Duplicate node ID: {node.id}")
        if not (math.isfinite(node.x) and math.isfinite(node.y)):
            raise StructuralValidationError(f"Node {node.id} has non-finite coordinates.")
        if node.additional_mass < 0:
            raise StructuralValidationError(f"Node {node.id} cannot have negative mass.")
        node_map[node.id] = node

    mat_map: Dict[str, Material] = {}
    for mat in model.materials:
        if mat.id in mat_map:
            raise StructuralValidationError(f"Duplicate material ID: {mat.id}")
        if mat.youngs_modulus <= 0:
            raise StructuralValidationError(f"Material {mat.name} must have positive Young's modulus.")
        if mat.density <= 0:
            raise StructuralValidationError(f"Material {mat.name} must have positive density.")
        mat_map[mat.id] = mat

    seen_members = set()
    for member in model.members:
        if member.id in seen_members:
            raise StructuralValidationError(f"Duplicate member ID: {member.id}")
        seen_members.add(member.id)

        if member.start_node_id not in node_map:
            raise StructuralValidationError(
                f"Member {member.id} references missing start node {member.start_node_id}."
            )
        if member.end_node_id not in node_map:
            raise StructuralValidationError(
                f"Member {member.id} references missing end node {member.end_node_id}."
            )
        if member.start_node_id == member.end_node_id:
            raise StructuralValidationError(
                f"Member {member.id} connects node {member.start_node_id} to itself."
            )
        if member.material_id not in mat_map:
            raise StructuralValidationError(
                f"Member {member.id} references missing material {member.material_id}."
            )
        if member.area <= 0:
            raise StructuralValidationError(
                f"Member {member.id} must have a positive cross-sectional area."
            )

        n1 = node_map[member.start_node_id]
        n2 = node_map[member.end_node_id]
        length = math.hypot(n2.x - n1.x, n2.y - n1.y)
        if length < 1e-9:
            raise StructuralValidationError(
                f"Member {member.id} has zero length between {n1.id} and {n2.id}."
            )

    return node_map, mat_map
