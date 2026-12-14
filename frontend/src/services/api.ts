import type {
  GeometryAnalyzeResponse,
  MatricesAssembleResponse,
  ModalAnalysisResponse,
  SolverComparisonResponse,
  SolverType,
  StabilityAnalyzeResponse,
  StaticAnalysisResponse,
  StructuralModel,
  SupportsAnalyzeResponse,
} from '../types/structural';
import { structuralEngine } from '../engine/structuralEngine';

export const api = {
  health: async () => ({ status: 'ok', service: 'StructureX Client-Side Engine' }),
  analyzeGeometry: async (
    model: StructuralModel,
    _signal?: AbortSignal
  ): Promise<GeometryAnalyzeResponse> => structuralEngine.analyzeGeometry(model),
  analyzeSupports: async (
    model: StructuralModel,
    _signal?: AbortSignal
  ): Promise<SupportsAnalyzeResponse> => structuralEngine.analyzeSupports(model),
  assembleMatrices: async (
    model: StructuralModel,
    _signal?: AbortSignal
  ): Promise<MatricesAssembleResponse> => structuralEngine.assembleMatrices(model),
  analyzeStability: async (
    model: StructuralModel,
    _signal?: AbortSignal
  ): Promise<StabilityAnalyzeResponse> => structuralEngine.analyzeStability(model),
  solveStatic: async (
    model: StructuralModel,
    solver: SolverType = 'numpy',
    _signal?: AbortSignal
  ): Promise<StaticAnalysisResponse> => structuralEngine.solveStatic(model, solver),
  solveModal: async (
    model: StructuralModel,
    _signal?: AbortSignal
  ): Promise<ModalAnalysisResponse> => structuralEngine.solveModal(model),
  compareSolvers: async (
    model: StructuralModel,
    _signal?: AbortSignal
  ): Promise<SolverComparisonResponse> => structuralEngine.compareSolvers(model),
};
