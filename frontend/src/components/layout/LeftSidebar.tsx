import React from 'react';
import {
  Activity,
  Anchor,
  Compass,
  Grid3X3,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import type { ModuleId } from '../../types/structural';

const MODULES: { id: ModuleId; num: string; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'geometry', num: '01', label: 'Bridge Geometry', icon: Compass },
  { id: 'supports', num: '02', label: 'Structural Supports', icon: Anchor },
  { id: 'matrices', num: '03', label: 'Matrix Analysis', icon: Grid3X3 },
  { id: 'stability', num: '04', label: 'Structural Stability', icon: ShieldAlert },
  { id: 'load-analysis', num: '05', label: 'Load Analysis', icon: Scale },
  { id: 'vibration', num: '06', label: 'Vibration Analysis', icon: Activity },
];

export const LeftSidebar: React.FC = () => {
  const { activeModule, setActiveModule, showGrid, showNodes, toggleGrid, toggleNodes } =
    useSimulationStore();

  return (
    <aside className="flex w-52 shrink-0 flex-col justify-between border-r border-[#283544] bg-[#141C25]">
      <div className="p-2">
        <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Mathematical Modules
        </div>
        <nav className="mt-1 space-y-0.5">
          {MODULES.map((m) => {
            const Icon = m.icon;
            const active = activeModule === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setActiveModule(m.id)}
                className={`flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-xs transition-colors ${
                  active
                    ? 'border-l-2 border-[#3B82F6] bg-[#1A2430] font-medium text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:bg-[#1A2430]/50 hover:text-[#F1F5F9]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#3B82F6]' : 'text-[#64748B]'}`} />
                <span className="font-mono text-[10px] text-[#64748B]">{m.num}</span>
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#283544] p-3 text-[11px]">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Viewport Overlays
        </div>
        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-center justify-between text-[#94A3B8]">
            <span>Engineering Grid</span>
            <input
              type="checkbox"
              checked={showGrid}
              onChange={toggleGrid}
              className="accent-[#3B82F6]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between text-[#94A3B8]">
            <span>Structural Nodes</span>
            <input
              type="checkbox"
              checked={showNodes}
              onChange={toggleNodes}
              className="accent-[#3B82F6]"
            />
          </label>
        </div>
      </div>
    </aside>
  );
};
