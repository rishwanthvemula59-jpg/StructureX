import React, { useState } from 'react';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { GeometryPanel } from '../../features/geometry/GeometryPanel';
import { SupportsPanel } from '../../features/supports/SupportsPanel';
import { MatricesPanel } from '../../features/matrices/MatricesPanel';
import { StabilityPanel } from '../../features/stability/StabilityPanel';
import { LoadAnalysisPanel } from '../../features/load-analysis/LoadAnalysisPanel';
import { VibrationPanel } from '../../features/vibration/VibrationPanel';

export const RightInspector: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const activeModule = useSimulationStore((s) => s.activeModule);

  if (collapsed) {
    return (
      <div className="flex w-9 shrink-0 flex-col items-center border-l border-[#283544] bg-[#141C25] py-2">
        <button
          onClick={() => setCollapsed(false)}
          title="Expand Inspector"
          className="rounded p-1.5 text-[#94A3B8] hover:bg-[#1A2430] hover:text-[#F1F5F9]"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-[#283544] bg-[#111820]">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-[#283544] px-3">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
          Mathematical Inspector
        </span>
        <button
          onClick={() => setCollapsed(true)}
          title="Collapse Inspector"
          className="rounded p-1 text-[#94A3B8] hover:bg-[#1A2430] hover:text-[#F1F5F9]"
        >
          <PanelRightClose className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {activeModule === 'geometry' && <GeometryPanel />}
        {activeModule === 'supports' && <SupportsPanel />}
        {activeModule === 'matrices' && <MatricesPanel />}
        {activeModule === 'stability' && <StabilityPanel />}
        {activeModule === 'load-analysis' && <LoadAnalysisPanel />}
        {activeModule === 'vibration' && <VibrationPanel />}
      </div>
    </aside>
  );
};
