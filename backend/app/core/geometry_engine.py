from __future__ import annotations

import math
from typing import List
from app.core.validation import validate_model
from app.schemas.structural import (
    ForceVectorInfo,
    GeometryAnalyzeResponse,
    MemberGeometryInfo,
    StructuralModel,
)


def analyze_geometry(model: StructuralModel) -> GeometryAnalyzeResponse:
    node_map, _ = validate_model(model)

    member_infos: List[MemberGeometryInfo] = []
    for m in model.members:
        if not m.enabled:
            continue
        n1 = node_map[m.start_node_id]
        n2 = node_map[m.end_node_id]
        dx = n2.x - n1.x
        dy = n2.y - n1.y
        length = math.hypot(dx, dy)
        angle_rad = math.atan2(dy, dx)
        angle_deg = math.degrees(angle_rad)
        c = dx / length
        s = dy / length
        member_infos.append(
            MemberGeometryInfo(
                member_id=m.id,
                start_node_id=m.start_node_id,
                end_node_id=m.end_node_id,
                dx=dx,
                dy=dy,
                length=length,
                angle_rad=angle_rad,
                angle_deg=angle_deg,
                cos_theta=c,
                sin_theta=s,
                unit_vector=[c, s],
            )
        )

    force_infos: List[ForceVectorInfo] = []
    for n in model.nodes:
        fx = n.force.fx
        fy = n.force.fy
        mag = math.hypot(fx, fy)
        ang = math.degrees(math.atan2(fy, fx)) if mag > 1e-12 else 0.0
        force_infos.append(
            ForceVectorInfo(
                node_id=n.id,
                fx=fx,
                fy=fy,
                magnitude=mag,
                angle_deg=ang,
            )
        )

    return GeometryAnalyzeResponse(
        members=member_infos,
        forces=force_infos,
        total_nodes=len(model.nodes),
        total_enabled_members=len(member_infos),
    )
