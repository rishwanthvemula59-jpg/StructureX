from __future__ import annotations

from enum import Enum
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class SupportType(str, Enum):
    FREE = "free"
    PIN = "pin"
    ROLLER = "roller"


class ForceInput(BaseModel):
    fx: float = 0.0  # Newtons (N)
    fy: float = 0.0  # Newtons (N)


class Node(BaseModel):
    id: str
    x: float  # meters (m)
    y: float  # meters (m)
    support: SupportType = SupportType.FREE
    force: ForceInput = Field(default_factory=ForceInput)
    additional_mass: float = 0.0  # kg


class Material(BaseModel):
    id: str
    name: str
    youngs_modulus: float  # Pascals (Pa), e.g. 200e9 for structural steel
    density: float  # kg/m^3, e.g. 7850 for structural steel


class Member(BaseModel):
    id: str
    start_node_id: str
    end_node_id: str
    material_id: str
    area: float  # m^2, e.g. 0.005
    enabled: bool = True


class LoadCase(BaseModel):
    vehicle_load: float = 0.0  # N (downward magnitude, positive = downward)
    vehicle_position: float = 0.0  # x-coordinate along bridge deck (m)
    deck_node_ids: List[str] = Field(default_factory=list)


class StructuralModel(BaseModel):
    nodes: List[Node]
    members: List[Member]
    materials: List[Material]
    load_case: Optional[LoadCase] = None


# --- Module 1: Geometry & Vectors ---
class MemberGeometryInfo(BaseModel):
    member_id: str
    start_node_id: str
    end_node_id: str
    dx: float
    dy: float
    length: float
    angle_rad: float
    angle_deg: float
    cos_theta: float
    sin_theta: float
    unit_vector: List[float]


class ForceVectorInfo(BaseModel):
    node_id: str
    fx: float
    fy: float
    magnitude: float
    angle_deg: float


class GeometryAnalyzeResponse(BaseModel):
    members: List[MemberGeometryInfo]
    forces: List[ForceVectorInfo]
    total_nodes: int
    total_enabled_members: int


# --- Module 2: Supports, Basis & Dimension ---
class NodeDofInfo(BaseModel):
    node_id: str
    support: SupportType
    restricted_dofs: List[int]  # global DOF indices
    free_dofs: List[int]  # global DOF indices
    available_basis: List[List[float]]
    restricted_basis: List[List[float]]


class SupportsAnalyzeResponse(BaseModel):
    total_dofs: int
    restricted_dof_count: int
    free_dof_count: int
    free_dof_indices: List[int]
    restricted_dof_indices: List[int]
    node_details: List[NodeDofInfo]


# --- Module 3: Matrix Analysis ---
class ElementMatrixInfo(BaseModel):
    member_id: str
    length: float
    angle_deg: float
    axial_stiffness: float  # AE/L
    local_matrix: List[List[float]]  # 4x4
    global_dof_map: List[int]  # [2i, 2i+1, 2j, 2j+1]


class MatricesAssembleResponse(BaseModel):
    total_dofs: int
    free_dofs: int
    free_dof_indices: List[int]
    global_stiffness: List[List[float]]
    reduced_stiffness: List[List[float]]
    element_matrices: List[ElementMatrixInfo]
    reduced_determinant: Optional[float] = None
    condition_number: Optional[float] = None
    is_singular: bool


# --- Module 4: Stability & Rank-Nullity ---
class StabilityAnalyzeResponse(BaseModel):
    free_dofs: int
    rank: int
    nullity: int
    is_stable: bool
    singular_values: List[float]
    null_space_modes: List[List[float]]  # each mode is length total_dofs (0 at fixed DOFs)
    message: str


# --- Module 5: Static Analysis & Solver Comparison ---
class StaticAnalysisRequest(BaseModel):
    model: StructuralModel
    solver: str = "numpy"  # "numpy" | "gaussian" | "lu" | "jacobi" | "gauss_seidel"


class MemberForceResult(BaseModel):
    member_id: str
    axial_force: float  # N (+ tension, - compression)
    axial_stress: float  # Pa
    state: str  # "tension" | "compression" | "neutral"


class StaticAnalysisResponse(BaseModel):
    is_solvable: bool
    solver_used: str
    execution_time_ms: float
    displacements: Dict[str, List[float]]  # node_id -> [ux, uy] (m)
    max_displacement: float  # m
    reactions: Dict[str, List[float]]  # node_id -> [rx, ry] (N)
    member_forces: List[MemberForceResult]
    residual_norm: float
    applied_force_vector: List[float]  # global F
    message: str


class SolverComparisonItem(BaseModel):
    solver: str
    converged: bool
    execution_time_ms: float
    residual_norm: Optional[float] = None
    iterations: Optional[int] = None
    convergence_history: Optional[List[float]] = None
    error: Optional[str] = None


class SolverComparisonResponse(BaseModel):
    is_solvable: bool
    results: List[SolverComparisonItem]
    message: str


# --- Module 6: Modal Analysis ---
class VibrationMode(BaseModel):
    mode_number: int
    eigenvalue: float
    angular_frequency: float  # rad/s
    frequency_hz: float  # Hz
    eigenvector: Dict[str, List[float]]  # node_id -> [dx, dy] normalized


class ModalAnalysisResponse(BaseModel):
    is_solvable: bool
    modes: List[VibrationMode]
    mass_matrix_diagonal: List[float]
    message: str
