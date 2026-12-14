import React, { useRef } from 'react';
import {
  Download,
  Play,
  Presentation,
  Redo2,
  RotateCcw,
  Undo2,
  Upload,
} from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import type { CameraPreset, ViewMode } from '../../types/structural';

export const TopToolbar: React.FC = () => {
  const {
    projectName,
    model,
    historyIndex,
    history,
    viewMode,
    cameraPreset,
    isAnalyzing,
    undo,
    redo,
    resetSimulation,
    setViewMode,
    setCameraPreset,
    setPresentationMode,
    runAllAnalyses,
    importModel,
    setAppPage,
  } = useSimulationStore();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(model, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed.nodes && parsed.members && parsed.materials) {
          importModel(parsed, file.name.replace('.json', ''));
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
  };

  return (
    <header className="flex h-11 shrink-0 items-center justify-between border-b border-[#283544] bg-[#111820] px-3 text-xs">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setAppPage('landing')}
          className="flex items-center gap-2 font-semibold tracking-tight text-[#F1F5F9] hover:text-[#60A5FA]"
        >
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#3B82F6]" />
          <span>StructureX</span>
        </button>
        <span className="text-[#283544]">|</span>
        <span className="font-mono text-[11px] text-[#94A3B8]">{projectName}</span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={undo}
          disabled={historyIndex <= 0}
          title="Undo"
          className="rounded border border-transparent p-1.5 text-[#94A3B8] hover:border-[#283544] hover:bg-[#1A2430] hover:text-[#F1F5F9] disabled:opacity-30"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={redo}
          disabled={historyIndex >= history.length - 1}
          title="Redo"
          className="rounded border border-transparent p-1.5 text-[#94A3B8] hover:border-[#283544] hover:bg-[#1A2430] hover:text-[#F1F5F9] disabled:opacity-30"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={resetSimulation}
          title="Reset simulation"
          className="rounded border border-transparent p-1.5 text-[#94A3B8] hover:border-[#283544] hover:bg-[#1A2430] hover:text-[#F1F5F9]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <span className="mx-1 text-[#283544]">|</span>

        {/* Camera Presets */}
        <select
          aria-label="Camera preset"
          value={cameraPreset}
          onChange={(e) => setCameraPreset(e.target.value as CameraPreset)}
          className="rounded border border-[#283544] bg-[#141C25] px-2 py-1 text-[11px] text-[#F1F5F9] focus:border-[#3B82F6] focus:outline-none"
        >
          <option value="perspective">3D Perspective</option>
          <option value="side">Side (XY)</option>
          <option value="top">Top (XZ)</option>
          <option value="front">Front (YZ)</option>
        </select>

        {/* View Mode */}
        <select
          aria-label="View mode"
          value={viewMode}
          onChange={(e) => setViewMode(e.target.value as ViewMode)}
          className="rounded border border-[#283544] bg-[#141C25] px-2 py-1 text-[11px] text-[#F1F5F9] focus:border-[#3B82F6] focus:outline-none"
        >
          <option value="solid">Solid Material</option>
          <option value="wireframe">Wireframe</option>
          <option value="stress">Axial Stress</option>
          <option value="deformed">Deformed Shape</option>
        </select>

        <span className="mx-1 text-[#283544]">|</span>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleImport}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          title="Import JSON"
          className="flex items-center gap-1 rounded border border-[#283544] bg-[#141C25] px-2 py-1 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
        >
          <Upload className="h-3 w-3" />
          <span>Import</span>
        </button>
        <button
          onClick={handleExport}
          title="Export JSON"
          className="flex items-center gap-1 rounded border border-[#283544] bg-[#141C25] px-2 py-1 text-[11px] text-[#94A3B8] hover:text-[#F1F5F9]"
        >
          <Download className="h-3 w-3" />
          <span>Export</span>
        </button>

        <button
          onClick={() => setPresentationMode(true)}
          className="flex items-center gap-1.5 rounded border border-[#283544] bg-[#1A2430] px-2.5 py-1 text-[11px] font-medium text-[#F1F5F9] hover:border-[#3B82F6]"
        >
          <Presentation className="h-3.5 w-3.5 text-[#3B82F6]" />
          <span>Present</span>
        </button>

        <button
          onClick={() => runAllAnalyses()}
          disabled={isAnalyzing}
          className="flex items-center gap-1.5 rounded bg-[#3B82F6] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2563EB] disabled:opacity-60"
        >
          <Play className="h-3 w-3 fill-current" />
          <span>{isAnalyzing ? 'Solving...' : 'Run Analysis'}</span>
        </button>
      </div>
    </header>
  );
};
