import React, { useMemo } from 'react';
import { useSimulationStore } from '../../store/useSimulationStore';
import type { SupportType } from '../../types/structural';
import { MathFormula } from '../../components/mathematics/MathFormula';

export const SupportsPanel: React.FC = () => {
  const {
    model,
    selectedNodeId,
    supportsResult,
    selectNode,
    updateNodeSupport,
  } = useSimulationStore();

  const activeNode = useMemo(
    () => model.nodes.find((n) => n.id === selectedNodeId) ?? model.nodes[0],
    [model.nodes, selectedNodeId]
  );

  const nodeDetail = useMemo(
    () => supportsResult?.node_details.find((d) => d.node_id === activeNode?.id),
    [supportsResult, activeNode]
  );

  return (
    <div className="space-y-4 text-xs">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Module 02 · Vector Spaces & Basis
        </div>
        <h3 className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
          Structural Supports & Dimension
        </h3>
        <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
          Each 2D truss node spans ℝ² with standard basis e₁ = (1, 0) and e₂ = (0, 1). Supports remove basis directions.
        </p>
      </div>

      {/* Global DOF Summary */}
      {supportsResult && (
        <div className="grid grid-cols-3 gap-1.5 rounded border border-[#283544] bg-[#141C25] p-2 text-center font-mono">
          <div>
            <div className="text-[10px] text-[#64748B]">Total DOFs</div>
            <div className="text-sm font-semibold text-[#F1F5F9]">
              {supportsResult.total_dofs}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#64748B]">Restricted</div>
            <div className="text-sm font-semibold text-[#EF6262]">
              {supportsResult.restricted_dof_count}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#64748B]">Free DOFs</div>
            <div className="text-sm font-semibold text-[#34D399]">
              {supportsResult.free_dof_count}
            </div>
          </div>
        </div>
      )}

      {/* Node Support Assignment */}
      <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#94A3B8]">Target Node</span>
          <select
            value={activeNode?.id}
            onChange={(e) => selectNode(e.target.value)}
            className="rounded border border-[#283544] bg-[#0B1016] px-2 py-1 font-mono text-[11px] text-[#F1F5F9]"
          >
            {model.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} ({n.support})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(['pin', 'roller', 'free'] as SupportType[]).map((sType) => {
            const active = activeNode?.support === sType;
            return (
              <button
                key={sType}
                onClick={() => activeNode && updateNodeSupport(activeNode.id, sType)}
                className={`rounded border py-1.5 text-[11px] font-medium capitalize transition-colors ${
                  active
                    ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#F1F5F9]'
                    : 'border-[#283544] bg-[#0B1016] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {sType}
              </button>
            );
          })}
        </div>

        {nodeDetail && (
          <div className="space-y-1 border-t border-[#283544] pt-2 font-mono text-[11px]">
            <div className="text-[#34D399]">
              Available Basis:{' '}
              {nodeDetail.available_basis.length > 0
                ? nodeDetail.available_basis.map((b) => `(${b.join(',')})`).join(', ')
                : '∅ (0 free DOFs)'}
            </div>
            <div className="text-[#EF6262]">
              Restricted:{' '}
              {nodeDetail.restricted_basis.length > 0
                ? nodeDetail.restricted_basis.map((b) => `(${b.join(',')})`).join(', ')
                : 'None'}
            </div>
          </div>
        )}
      </div>

      <details className="rounded border border-[#283544] bg-[#111820] p-2.5">
        <summary className="cursor-pointer text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]">
          How is this calculated?
        </summary>
        <div className="mt-2 space-y-2 text-[11px] text-[#94A3B8]">
          <MathFormula block tex="\mathbf{e}_1 = \begin{bmatrix} 1 \\ 0 \end{bmatrix}, \quad \mathbf{e}_2 = \begin{bmatrix} 0 \\ 1 \end{bmatrix}" />
          <p>
            A pin support removes both basis vectors (dim = 0). A horizontal roller removes{' '}
            <MathFormula tex="\mathbf{e}_2" /> (dim = 1). Note: counting supports alone does not prove global structural stability.
          </p>
        </div>
      </details>
    </div>
  );
};
