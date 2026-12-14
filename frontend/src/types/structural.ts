export type SupportType = 'free' | 'pin' | 'roller';

export type ModuleId =
  | 'geometry'
  | 'supports'
  | 'matrices'
  | 'stability'
  | 'load-analysis'
  | 'vibration';

export type ViewMode = 'solid' | 'wireframe' | 'stress' | 'deformed';
export type CameraPreset = 'perspective' | 'side' | 'top' | 'front';
export type SolverType = 'numpy' | 'gaussian' | 'lu';

export interface ForceInput {
  fx: number; // N
  fy: number; // N
}

export interface StructuralNode {
  id: string;
  x: number; // m
  y: number; // m
  support: SupportType;
  force: ForceInput;
  additional_mass?: number; // kg
}

export interface Material {
  id: string;
  name: string;
  youngs_modulus: number; // Pa
  density: number; // kg/m^3
}

export interface StructuralMember {
  id: string;
  start_node_id: string;
  end_node_id: string;
  material_id: string;
  area: number; // m^2
  enabled: boolean;
}

export interface LoadCase {
  vehicle_load: number; // N
  vehicle_position: number; // m
  deck_node_ids: string[];
}

export interface StructuralModel {
  nodes: StructuralNode[];
  members: StructuralMember[];
  materials: Material[];
  load_case?: LoadCase;
}

export interface MemberGeometryInfo {
  member_id: string;
  start_node_id: string;
  end_node_id: string;
  dx: number;
  dy: number;
  length: number;
  angle_rad: number;
  angle_deg: number;
  cos_theta: number;
  sin_theta: number;
  unit_vector: [number, number];
}

export interface ForceVectorInfo {
  node_id: string;
  fx: number;
  fy: number;
  magnitude: number;
  angle_deg: number;
}

export interface GeometryAnalyzeResponse {
  members: MemberGeometryInfo[];
  forces: ForceVectorInfo[];
  total_nodes: number;
  total_enabled_members: number;
}

export interface NodeDofInfo {
  node_id: string;
  support: SupportType;
  restricted_dofs: number[];
  free_dofs: number[];
  available_basis: number[][];
  restricted_basis: number[][];
}

export interface SupportsAnalyzeResponse {
  total_dofs: number;
  restricted_dof_count: number;
  free_dof_count: number;
  free_dof_indices: number[];
  restricted_dof_indices: number[];
  node_details: NodeDofInfo[];
}

export interface ElementMatrixInfo {
  member_id: string;
  length: number;
  angle_deg: number;
  axial_stiffness: number;
  local_matrix: number[][];
  global_dof_map: number[];
}

export interface MatricesAssembleResponse {
  total_dofs: number;
  free_dofs: number;
  free_dof_indices: number[];
  global_stiffness: number[][];
  reduced_stiffness: number[][];
  element_matrices: ElementMatrixInfo[];
  reduced_determinant: number | null;
  condition_number: number | null;
  is_singular: boolean;
}

export interface StabilityAnalyzeResponse {
  free_dofs: number;
  rank: number;
  nullity: number;
  is_stable: boolean;
  singular_values: number[];
  null_space_modes: number[][];
  message: string;
}

export interface MemberForceResult {
  member_id: string;
  axial_force: number;
  axial_stress: number;
  state: 'tension' | 'compression' | 'neutral';
}

export interface StaticAnalysisResponse {
  is_solvable: boolean;
  solver_used: string;
  execution_time_ms: number;
  displacements: Record<string, [number, number]>;
  max_displacement: number;
  reactions: Record<string, [number, number]>;
  member_forces: MemberForceResult[];
  residual_norm: number;
  applied_force_vector: number[];
  message: string;
}

export interface SolverComparisonItem {
  solver: string;
  converged: boolean;
  execution_time_ms: number;
  residual_norm: number | null;
  iterations: number | null;
  convergence_history: number[] | null;
  error: string | null;
}

export interface SolverComparisonResponse {
  is_solvable: boolean;
  results: SolverComparisonItem[];
  message: string;
}

export interface VibrationMode {
  mode_number: number;
  eigenvalue: number;
  angular_frequency: number;
  frequency_hz: number;
  eigenvector: Record<string, [number, number]>;
}

export interface ModalAnalysisResponse {
  is_solvable: boolean;
  modes: VibrationMode[];
  mass_matrix_diagonal: number[];
  message: string;
}
