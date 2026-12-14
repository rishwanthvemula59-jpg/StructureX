import { create } from 'zustand';
import type {
  CameraPreset,
  GeometryAnalyzeResponse,
  MatricesAssembleResponse,
  ModalAnalysisResponse,
  ModuleId,
  SolverComparisonResponse,
  SolverType,
  StabilityAnalyzeResponse,
  StaticAnalysisResponse,
  StructuralModel,
  SupportType,
  SupportsAnalyzeResponse,
  ViewMode,
} from '../types/structural';
import { createDefaultWarrenBridge } from '../utils/defaultBridge';
import { api } from '../services/api';

interface SimulationState {
  // Navigation & App Mode
  appPage: 'landing' | 'workspace';
  activeModule: ModuleId;
  presentationMode: boolean;
  presentationChapter: number; // 0..5

  // Shared Structural Model + History
  projectName: string;
  model: StructuralModel;
  history: StructuralModel[];
  historyIndex: number;

  // Selection
  selectedNodeId: string | null;
  selectedMemberId: string | null;

  // Viewport Controls
  viewMode: ViewMode;
  cameraPreset: CameraPreset;
  showGrid: boolean;
  showNodes: boolean;
  deformationScale: number;

  // Vehicle & Load Animation (Module 5)
  vehiclePlaying: boolean;
  vehicleSpeed: number;
  activeSolver: SolverType;

  // Vibration Animation (Module 6)
  activeModeIndex: number; // 0, 1, 2
  vibrationPlaying: boolean;
  vibrationSpeed: number;
  vibrationAmplitude: number;

  // Analysis Results
  isAnalyzing: boolean;
  analysisError: string | null;
  geometryResult: GeometryAnalyzeResponse | null;
  supportsResult: SupportsAnalyzeResponse | null;
  matricesResult: MatricesAssembleResponse | null;
  stabilityResult: StabilityAnalyzeResponse | null;
  staticResult: StaticAnalysisResponse | null;
  modalResult: ModalAnalysisResponse | null;
  solverComparison: SolverComparisonResponse | null;
  solverLogs: string[];

  // Actions
  setAppPage: (page: 'landing' | 'workspace') => void;
  setActiveModule: (mod: ModuleId) => void;
  setPresentationMode: (enabled: boolean) => void;
  setPresentationChapter: (chapter: number) => void;
  selectNode: (id: string | null) => void;
  selectMember: (id: string | null) => void;
  setViewMode: (mode: ViewMode) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  toggleGrid: () => void;
  toggleNodes: () => void;
  setDeformationScale: (scale: number) => void;

  // Model Mutations
  updateNodeForce: (nodeId: string, fx: number, fy: number) => void;
  updateNodeSupport: (nodeId: string, support: SupportType) => void;
  toggleMemberEnabled: (memberId: string) => void;
  restoreAllMembers: () => void;
  updateMemberProperties: (memberId: string, area: number, materialId: string) => void;
  updateVehicleLoad: (loadN: number) => void;
  updateVehiclePosition: (x: number) => void;
  setVehiclePlaying: (playing: boolean) => void;
  setVehicleSpeed: (speed: number) => void;
  setActiveSolver: (solver: SolverType) => void;

  // Modal Controls
  setActiveModeIndex: (idx: number) => void;
  setVibrationPlaying: (playing: boolean) => void;
  setVibrationSpeed: (speed: number) => void;
  setVibrationAmplitude: (amp: number) => void;

  // Project Management
  undo: () => void;
  redo: () => void;
  resetSimulation: () => void;
  importModel: (model: StructuralModel, name?: string) => void;

  // Backend Sync
  runAllAnalyses: () => Promise<void>;
  runSolverComparison: () => Promise<void>;
}

let activeAbortController: AbortController | null = null;

function pushHistory(
  state: SimulationState,
  nextModel: StructuralModel
): Partial<SimulationState> {
  const truncated = state.history.slice(0, state.historyIndex + 1);
  return {
    model: nextModel,
    history: [...truncated, nextModel],
    historyIndex: truncated.length,
  };
}

export const useSimulationStore = create<SimulationState>((set, get) => {
  const initialModel = createDefaultWarrenBridge();

  return {
    appPage: 'landing',
    activeModule: 'geometry',
    presentationMode: false,
    presentationChapter: 0,

    projectName: 'Warren Truss Span-24m',
    model: initialModel,
    history: [initialModel],
    historyIndex: 0,

    selectedNodeId: 'N3',
    selectedMemberId: 'M11',

    viewMode: 'solid',
    cameraPreset: 'perspective',
    showGrid: true,
    showNodes: true,
    deformationScale: 80,

    vehiclePlaying: false,
    vehicleSpeed: 4.0,
    activeSolver: 'numpy',

    activeModeIndex: 0,
    vibrationPlaying: true,
    vibrationSpeed: 1.0,
    vibrationAmplitude: 0.6,

    isAnalyzing: false,
    analysisError: null,
    geometryResult: null,
    supportsResult: null,
    matricesResult: null,
    stabilityResult: null,
    staticResult: null,
    modalResult: null,
    solverComparison: null,
    solverLogs: ['[System] StructureX engine initialized.'],

    setAppPage: (page) => set({ appPage: page }),
    setActiveModule: (mod) => {
      const updates: Partial<SimulationState> = { activeModule: mod };
      if (mod === 'load-analysis') {
        updates.viewMode = 'stress';
      } else if (mod === 'geometry' || mod === 'supports') {
        updates.viewMode = 'solid';
      }
      set(updates);
    },
    setPresentationMode: (enabled) => {
      set({ presentationMode: enabled, presentationChapter: 0 });
      if (enabled) {
        get().setPresentationChapter(0);
      }
    },
    setPresentationChapter: (chapter) => {
      const modules: ModuleId[] = [
        'geometry',
        'supports',
        'matrices',
        'stability',
        'load-analysis',
        'vibration',
      ];
      const clamped = Math.max(0, Math.min(5, chapter));
      const mod = modules[clamped];

      // Auto-configure each chapter's live 3D simulation scenario
      const fresh = createDefaultWarrenBridge();
      if (mod === 'stability') {
        // Disable diagonal M11 to trigger real SVD null-space mechanism
        fresh.members = fresh.members.map((m) =>
          m.id === 'M11' ? { ...m, enabled: false } : m
        );
      }

      set({
        presentationChapter: clamped,
        activeModule: mod,
        model: fresh,
        viewMode: mod === 'load-analysis' ? 'stress' : 'solid',
        vehiclePlaying: mod === 'load-analysis',
        vibrationPlaying: mod === 'vibration',
        activeModeIndex: 0,
      });
      get().runAllAnalyses();
    },
    selectNode: (id) => set({ selectedNodeId: id }),
    selectMember: (id) => set({ selectedMemberId: id }),
    setViewMode: (mode) => set({ viewMode: mode }),
    setCameraPreset: (preset) => set({ cameraPreset: preset }),
    toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
    toggleNodes: () => set((s) => ({ showNodes: !s.showNodes })),
    setDeformationScale: (scale) => set({ deformationScale: scale }),

    updateNodeForce: (nodeId, fx, fy) => {
      const state = get();
      const nextModel: StructuralModel = {
        ...state.model,
        nodes: state.model.nodes.map((n) =>
          n.id === nodeId ? { ...n, force: { fx, fy } } : n
        ),
      };
      set(pushHistory(state, nextModel));
      get().runAllAnalyses();
    },

    updateNodeSupport: (nodeId, support) => {
      const state = get();
      const nextModel: StructuralModel = {
        ...state.model,
        nodes: state.model.nodes.map((n) =>
          n.id === nodeId ? { ...n, support } : n
        ),
      };
      set(pushHistory(state, nextModel));
      get().runAllAnalyses();
    },

    toggleMemberEnabled: (memberId) => {
      const state = get();
      const nextModel: StructuralModel = {
        ...state.model,
        members: state.model.members.map((m) =>
          m.id === memberId ? { ...m, enabled: !m.enabled } : m
        ),
      };
      set(pushHistory(state, nextModel));
      get().runAllAnalyses();
    },

    restoreAllMembers: () => {
      const state = get();
      const nextModel: StructuralModel = {
        ...state.model,
        members: state.model.members.map((m) => ({ ...m, enabled: true })),
      };
      set(pushHistory(state, nextModel));
      get().runAllAnalyses();
    },

    updateMemberProperties: (memberId, area, materialId) => {
      const state = get();
      const nextModel: StructuralModel = {
        ...state.model,
        members: state.model.members.map((m) =>
          m.id === memberId ? { ...m, area, material_id: materialId } : m
        ),
      };
      set(pushHistory(state, nextModel));
      get().runAllAnalyses();
    },

    updateVehicleLoad: (loadN) => {
      const state = get();
      const nextModel: StructuralModel = {
        ...state.model,
        load_case: {
          vehicle_load: loadN,
          vehicle_position: state.model.load_case?.vehicle_position ?? 12,
          deck_node_ids: state.model.load_case?.deck_node_ids ?? ['N1', 'N2', 'N3', 'N4', 'N5'],
        },
      };
      set({ model: nextModel });
      get().runAllAnalyses();
    },

    updateVehiclePosition: (x) => {
      const state = get();
      const nextModel: StructuralModel = {
        ...state.model,
        load_case: {
          vehicle_load: state.model.load_case?.vehicle_load ?? 120000,
          vehicle_position: x,
          deck_node_ids: state.model.load_case?.deck_node_ids ?? ['N1', 'N2', 'N3', 'N4', 'N5'],
        },
      };
      set({ model: nextModel });
      get().runAllAnalyses();
    },

    setVehiclePlaying: (playing) => set({ vehiclePlaying: playing }),
    setVehicleSpeed: (speed) => set({ vehicleSpeed: speed }),
    setActiveSolver: (solver) => {
      set({ activeSolver: solver });
      get().runAllAnalyses();
    },

    setActiveModeIndex: (idx) => set({ activeModeIndex: idx }),
    setVibrationPlaying: (playing) => set({ vibrationPlaying: playing }),
    setVibrationSpeed: (speed) => set({ vibrationSpeed: speed }),
    setVibrationAmplitude: (amp) => set({ vibrationAmplitude: amp }),

    undo: () => {
      const { history, historyIndex } = get();
      if (historyIndex > 0) {
        const nextIdx = historyIndex - 1;
        set({ model: history[nextIdx], historyIndex: nextIdx });
        get().runAllAnalyses();
      }
    },

    redo: () => {
      const { history, historyIndex } = get();
      if (historyIndex < history.length - 1) {
        const nextIdx = historyIndex + 1;
        set({ model: history[nextIdx], historyIndex: nextIdx });
        get().runAllAnalyses();
      }
    },

    resetSimulation: () => {
      const fresh = createDefaultWarrenBridge();
      set({
        model: fresh,
        history: [fresh],
        historyIndex: 0,
        selectedNodeId: 'N3',
        selectedMemberId: 'M11',
        vehiclePlaying: false,
        analysisError: null,
      });
      get().runAllAnalyses();
    },

    importModel: (model, name) => {
      set({
        model,
        projectName: name || 'Imported Bridge Project',
        history: [model],
        historyIndex: 0,
      });
      get().runAllAnalyses();
    },

    runAllAnalyses: async () => {
      if (activeAbortController) {
        activeAbortController.abort();
      }
      const controller = new AbortController();
      activeAbortController = controller;

      const { model, activeSolver } = get();
      set({ isAnalyzing: true, analysisError: null });

      try {
        const [geom, supp, mat, stab, stat, modal] = await Promise.all([
          api.analyzeGeometry(model, controller.signal),
          api.analyzeSupports(model, controller.signal),
          api.assembleMatrices(model, controller.signal),
          api.analyzeStability(model, controller.signal),
          api.solveStatic(model, activeSolver, controller.signal),
          api.solveModal(model, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        const logEntry = `[${new Date().toLocaleTimeString()}] Rank=${stab.rank}/${stab.free_dofs} | ${
          stat.is_solvable
            ? `Max Disp=${(stat.max_displacement * 1000).toFixed(3)} mm | Residual=${stat.residual_norm.toExponential(2)}`
            : 'Mechanism detected (Singular K)'
        }`;

        set((s) => ({
          isAnalyzing: false,
          geometryResult: geom,
          supportsResult: supp,
          matricesResult: mat,
          stabilityResult: stab,
          staticResult: stat,
          modalResult: modal,
          solverLogs: [logEntry, ...s.solverLogs].slice(0, 30),
        }));
      } catch (err: unknown) {
        if ((err as Error).name === 'AbortError') return;
        set({
          isAnalyzing: false,
          analysisError: (err as Error).message || 'Analysis failed',
        });
      }
    },

    runSolverComparison: async () => {
      const { model } = get();
      try {
        const comp = await api.compareSolvers(model);
        set({ solverComparison: comp });
      } catch (err: unknown) {
        set({ analysisError: (err as Error).message });
      }
    },
  };
});
