import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';

export const BottomPanel: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { staticResult, stabilityResult, modalResult, solverLogs } =
    useSimulationStore();

  return (
    <div className="shrink-0 border-t border-[#283544] bg-[#111820]">
      <div className="flex h-7 items-center justify-between px-3 text-[11px]">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center gap-1.5 font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <Terminal className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span>Solver & Analysis Output</span>
            {collapsed ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {staticResult && (
            <div className="hidden items-center gap-3 font-mono text-[10px] text-[#94A3B8] sm:flex">
              <span>
                Max δ:{' '}
                <strong className="text-[#F1F5F9]">
                  {(staticResult.max_displacement * 1000).toFixed(3)} mm
                </strong>
              </span>
              <span>
                Rank:{' '}
                <strong
                  className={
                    stabilityResult?.is_stable ? 'text-[#34D399]' : 'text-[#EF4444]'
                  }
                >
                  {stabilityResult?.rank}/{stabilityResult?.free_dofs}
                </strong>
              </span>
              {modalResult?.modes[0] && (
                <span>
                  f₁:{' '}
                  <strong className="text-[#38BDF8]">
                    {modalResult.modes[0].frequency_hz.toFixed(2)} Hz
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {!collapsed && (
        <div className="h-24 overflow-y-auto border-t border-[#283544] bg-[#0B1016] px-3 py-1.5 font-mono text-[11px] text-[#94A3B8]">
          {solverLogs.map((log, i) => (
            <div key={i} className="leading-5">
              {log}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
