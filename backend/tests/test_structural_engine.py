from __future__ import annotations

import math
import numpy as np
from fastapi.testclient import TestClient

from app.core.geometry_engine import analyze_geometry
from app.core.linear_solver import compare_solvers, solve_static
from app.core.modal_solver import solve_modal
from app.core.rank_engine import analyze_stability
from app.core.stiffness_engine import assemble_matrices, build_stiffness_matrices
from app.main import app
from app.schemas.structural import (
    ForceInput,
    Material,
    Member,
    Node,
    StructuralModel,
    SupportType,
)

client = TestClient(app)

STEEL = Material(id="steel", name="Structural Steel", youngs_modulus=200e9, density=7850.0)


def test_single_axial_bar():
    """Analytical reference: u = F*L / (A*E) for a 1D bar along X."""
    L = 4.0
    A = 0.01
    F = 100_000.0
    model = StructuralModel(
        nodes=[
            Node(id="n1", x=0.0, y=0.0, support=SupportType.PIN),
            Node(id="n2", x=L, y=0.0, support=SupportType.ROLLER, force=ForceInput(fx=F, fy=0.0)),
        ],
        members=[Member(id="m1", start_node_id="n1", end_node_id="n2", material_id="steel", area=A)],
        materials=[STEEL],
    )
    res = solve_static(model, solver="gaussian")
    assert res.is_solvable
    expected_u = (F * L) / (A * STEEL.youngs_modulus)
    assert math.isclose(res.displacements["n2"][0], expected_u, rel_tol=1e-9)
    assert math.isclose(res.reactions["n1"][0], -F, rel_tol=1e-9)
    assert math.isclose(res.member_forces[0].axial_force, F, rel_tol=1e-9)
    assert res.member_forces[0].state == "tension"


def test_three_member_triangular_truss():
    """Equilateral-like triangular truss: check symmetry of K and static equilibrium."""
    model = StructuralModel(
        nodes=[
            Node(id="n1", x=0.0, y=0.0, support=SupportType.PIN),
            Node(id="n2", x=4.0, y=0.0, support=SupportType.ROLLER),
            Node(id="n3", x=2.0, y=3.0, support=SupportType.FREE, force=ForceInput(fx=0.0, fy=-50_000.0)),
        ],
        members=[
            Member(id="m1", start_node_id="n1", end_node_id="n2", material_id="steel", area=0.005),
            Member(id="m2", start_node_id="n1", end_node_id="n3", material_id="steel", area=0.005),
            Member(id="m3", start_node_id="n2", end_node_id="n3", material_id="steel", area=0.005),
        ],
        materials=[STEEL],
    )
    K_g, K_r, _, _, _, _ = build_stiffness_matrices(model)
    assert np.allclose(K_g, K_g.T)
    assert np.allclose(K_r, K_r.T)

    res = solve_static(model, solver="lu")
    assert res.is_solvable
    assert res.residual_norm < 1e-8
    # Vertical reactions should sum to +50,000 N
    ry_sum = res.reactions["n1"][1] + res.reactions["n2"][1]
    assert math.isclose(ry_sum, 50_000.0, rel_tol=1e-7)
    # Bottom chord is in tension, diagonals in compression
    forces_by_id = {mf.member_id: mf for mf in res.member_forces}
    assert forces_by_id["m1"].state == "tension"
    assert forces_by_id["m2"].state == "compression"
    assert forces_by_id["m3"].state == "compression"


def test_braced_vs_unbraced_rectangular_truss():
    """Module 4 built-in experiment: braced (rank=4, nullity=0) vs unbraced (rank=3, nullity=1)."""
    base_nodes = [
        Node(id="n1", x=0.0, y=0.0, support=SupportType.PIN),
        Node(id="n2", x=4.0, y=0.0, support=SupportType.PIN),
        Node(id="n3", x=0.0, y=3.0, support=SupportType.FREE),
        Node(id="n4", x=4.0, y=3.0, support=SupportType.FREE),
    ]
    braced_members = [
        Member(id="m1", start_node_id="n1", end_node_id="n3", material_id="steel", area=0.005),
        Member(id="m2", start_node_id="n2", end_node_id="n4", material_id="steel", area=0.005),
        Member(id="m3", start_node_id="n3", end_node_id="n4", material_id="steel", area=0.005),
        Member(id="m4", start_node_id="n1", end_node_id="n4", material_id="steel", area=0.005, enabled=True),
    ]
    braced_model = StructuralModel(nodes=base_nodes, members=braced_members, materials=[STEEL])
    stab_braced = analyze_stability(braced_model)
    assert stab_braced.free_dofs == 4
    assert stab_braced.rank == 4
    assert stab_braced.nullity == 0
    assert stab_braced.is_stable is True

    unbraced_members = [m.model_copy(update={"enabled": m.id != "m4"}) for m in braced_members]
    unbraced_model = StructuralModel(nodes=base_nodes, members=unbraced_members, materials=[STEEL])
    stab_unbraced = analyze_stability(unbraced_model)
    assert stab_unbraced.free_dofs == 4
    assert stab_unbraced.rank == 3
    assert stab_unbraced.nullity == 1
    assert stab_unbraced.is_stable is False
    assert len(stab_unbraced.null_space_modes) == 1

    # Static solver should refuse to solve singular system
    static_res = solve_static(unbraced_model)
    assert static_res.is_solvable is False


def test_modal_analysis_two_dof():
    """Verify modal analysis returns valid positive eigenvalues and frequencies."""
    model = StructuralModel(
        nodes=[
            Node(id="n1", x=0.0, y=0.0, support=SupportType.PIN),
            Node(id="n2", x=4.0, y=0.0, support=SupportType.ROLLER),
            Node(id="n3", x=2.0, y=3.0, support=SupportType.FREE, additional_mass=500.0),
        ],
        members=[
            Member(id="m1", start_node_id="n1", end_node_id="n2", material_id="steel", area=0.005),
            Member(id="m2", start_node_id="n1", end_node_id="n3", material_id="steel", area=0.005),
            Member(id="m3", start_node_id="n2", end_node_id="n3", material_id="steel", area=0.005),
        ],
        materials=[STEEL],
    )
    modal_res = solve_modal(model, num_modes=3)
    assert modal_res.is_solvable
    assert len(modal_res.modes) == 3
    assert modal_res.modes[0].frequency_hz <= modal_res.modes[1].frequency_hz <= modal_res.modes[2].frequency_hz


def test_api_health_and_geometry():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    payload = {
        "nodes": [
            {"id": "n1", "x": 0.0, "y": 0.0, "support": "pin", "force": {"fx": 0, "fy": 0}},
            {"id": "n2", "x": 3.0, "y": 4.0, "support": "free", "force": {"fx": 30000, "fy": -40000}},
        ],
        "members": [
            {"id": "m1", "start_node_id": "n1", "end_node_id": "n2", "material_id": "steel", "area": 0.005}
        ],
        "materials": [{"id": "steel", "name": "Steel", "youngs_modulus": 200e9, "density": 7850}],
    }
    geom_resp = client.post("/api/geometry/analyze", json=payload)
    assert geom_resp.status_code == 200
    data = geom_resp.json()
    assert math.isclose(data["members"][0]["length"], 5.0, rel_tol=1e-9)
    assert math.isclose(data["forces"][1]["magnitude"], 50000.0, rel_tol=1e-9)
