import React from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { MathFormula } from '../../components/mathematics/MathFormula';

export const StabilityPanel: React.FC = () => {
  const {
    model,
    stabilityResult,
    toggleMemberEnabled,
    restoreAllMembers,
  } = useSimulationStore();

  const diagonalMembers = model.members.filter((m) =>
    ['M8', 'M9', 'M10', 'M11', 'M12', 'M13', 'M14', 'M15'].includes(m.id)
  );

  return (
    <div className="space-y-4 text-xs">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Module 04 · Rank-Nullity Theorem
        </div>
        <h3 className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
          Structural Stability & Mechanisms
        </h3>
      </div>

      {/* Rank-Nullity Status */}
      {stabilityResult && (
        <div
          className={`rounded border p-2.5 ${
            stabilityResult.is_stable
              ? 'border-[#34D399]/40 bg-[#34D399]/10'
              : 'border-[#EF4444]/50 bg-[#EF4444]/10'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {stabilityResult.is_stable ? (
              <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-[#EF4444]" />
            )}
            <span className="text-[#F1F5F9]">
              {stabilityResult.is_stable ? 'Kinematically Stable' : 'Mechanism Detected'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#94A3B8]">{stabilityResult.message}</p>

          <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded bg-[#0B1016]/70 p-2 text-center font-mono">
            <div>
              <div className="text-[10px] text-[#64748B]">Free DOFs (n)</div>
              <div className="text-sm font-semibold text-[#F1F5F9]">
                {stabilityResult.free_dofs}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">Rank(K)</div>
              <div className="text-sm font-semibold text-[#38BDF8]">
                {stabilityResult.rank}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#64748B]">Nullity(K)</div>
              <div
                className={`text-sm font-semibold ${
                  stabilityResult.nullity > 0 ? 'text-[#EF4444]' : 'text-[#34D399]'
                }`}
              >
                {stabilityResult.nullity}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toggle Diagonal Braces */}
      <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#F1F5F9]">
            Toggle Diagonal Braces
          </span>
          <button
            onClick={restoreAllMembers}
            className="flex items-center gap-1 rounded border border-[#283544] bg-[#0B1016] px-2 py-0.5 text-[10px] text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Restore All</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {diagonalMembers.map((m) => (
            <button
              key={m.id}
              onClick={() => toggleMemberEnabled(m.id)}
              className={`rounded border px-2 py-1 text-left font-mono text-[11px] transition-colors ${
                m.enabled
                  ? 'border-[#283544] bg-[#0B1016] text-[#F1F5F9] hover:border-[#3B82F6]'
                  : 'border-[#EF4444]/50 bg-[#EF4444]/10 text-[#EF4444] line-through'
              }`}
            >
              {m.id} ({m.start_node_id}–{m.end_node_id})
            </button>
          ))}
        </div>
      </div>

      <details className="rounded border border-[#283544] bg-[#111820] p-2.5">
        <summary className="cursor-pointer text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]">
          How is this calculated?
        </summary>
        <div className="mt-2 space-y-2 text-[11px] text-[#94A3B8]">
          <MathFormula block tex="\text{Rank}(K_{\text{red}}) + \text{Nullity}(K_{\text{red}}) = n" />
          <p>
            Numerical rank is computed via Singular Value Decomposition (SVD). When Nullity &gt; 0, zero-stiffness displacement modes exist and static analysis is halted.
          </p>
        </div>
      </details>
    </div>
  );
};
