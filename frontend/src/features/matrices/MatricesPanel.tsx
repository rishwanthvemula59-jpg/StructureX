import React, { useMemo, useState } from 'react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { MathFormula } from '../../components/mathematics/MathFormula';

export const MatricesPanel: React.FC = () => {
  const {
    model,
    selectedMemberId,
    matricesResult,
    selectMember,
    updateMemberProperties,
  } = useSimulationStore();

  const [hoveredCell, setHoveredCell] = useState<{
    r: number;
    c: number;
    val: number;
  } | null>(null);

  const activeMember = useMemo(
    () => model.members.find((m) => m.id === selectedMemberId) ?? model.members[0],
    [model.members, selectedMemberId]
  );

  const elemMatrix = useMemo(
    () =>
      matricesResult?.element_matrices.find((e) => e.member_id === activeMember?.id) ??
      matricesResult?.element_matrices[0],
    [matricesResult, activeMember]
  );

  const reduced = matricesResult?.reduced_stiffness ?? [];
  const maxAbs = useMemo(() => {
    let m = 1;
    for (const row of reduced) {
      for (const v of row) {
        if (Math.abs(v) > m) m = Math.abs(v);
      }
    }
    return m;
  }, [reduced]);

  return (
    <div className="space-y-4 text-xs">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Module 03 · Matrices & Stiffness
        </div>
        <h3 className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
          Element & Global Stiffness Matrices
        </h3>
      </div>

      {/* Member Properties */}
      {activeMember && (
        <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#94A3B8]">Member</span>
            <select
              value={activeMember.id}
              onChange={(e) => selectMember(e.target.value)}
              className="rounded border border-[#283544] bg-[#0B1016] px-2 py-1 font-mono text-[11px] text-[#F1F5F9]"
            >
              {model.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} ({m.start_node_id}–{m.end_node_id})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#94A3B8]">Material</span>
            <select
              value={activeMember.material_id}
              onChange={(e) =>
                updateMemberProperties(activeMember.id, activeMember.area, e.target.value)
              }
              className="rounded border border-[#283544] bg-[#0B1016] px-2 py-1 text-[11px] text-[#F1F5F9]"
            >
              {model.materials.map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#94A3B8]">Cross-Section Area (A)</span>
              <span className="font-mono text-[#F1F5F9]">
                {(activeMember.area * 1e4).toFixed(1)} cm²
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={200}
              step={5}
              value={activeMember.area * 1e4}
              onChange={(e) =>
                updateMemberProperties(
                  activeMember.id,
                  Number(e.target.value) / 1e4,
                  activeMember.material_id
                )
              }
              className="w-full accent-[#3B82F6]"
            />
          </div>
        </div>
      )}

      {/* 4x4 Element Stiffness Matrix */}
      {elemMatrix && (
        <div className="rounded border border-[#283544] bg-[#141C25] p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#F1F5F9]">
              4×4 Element Matrix k ({elemMatrix.member_id})
            </span>
            <span className="font-mono text-[10px] text-[#94A3B8]">
              AE/L = {(elemMatrix.axial_stiffness / 1e6).toFixed(1)} MN/m
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1 font-mono text-[10px]">
            {elemMatrix.local_matrix.flatMap((row, r) =>
              row.map((val, c) => (
                <div
                  key={`${r}-${c}`}
                  className="rounded bg-[#0B1016] px-1 py-1 text-right text-[#F1F5F9]"
                >
                  {(val / 1e6).toFixed(1)}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Reduced Stiffness Matrix Heatmap */}
      {matricesResult && reduced.length > 0 && (
        <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#F1F5F9]">
              Reduced K ({matricesResult.free_dofs}×{matricesResult.free_dofs})
            </span>
            <span className="font-mono text-[10px] text-[#94A3B8]">
              κ = {matricesResult.condition_number?.toExponential(1) ?? '∞'}
            </span>
          </div>

          <div
            className="grid gap-px bg-[#283544] p-px"
            style={{
              gridTemplateColumns: `repeat(${reduced.length}, minmax(0, 1fr))`,
            }}
          >
            {reduced.map((row, r) =>
              row.map((val, c) => {
                const norm = val / maxAbs;
                const bg =
                  Math.abs(val) < 1e-6
                    ? '#0B1016'
                    : norm > 0
                    ? `rgba(56, 189, 248, ${0.15 + 0.85 * Math.min(1, norm)})`
                    : `rgba(239, 98, 98, ${0.15 + 0.85 * Math.min(1, -norm)})`;
                return (
                  <div
                    key={`${r}-${c}`}
                    onMouseEnter={() => setHoveredCell({ r, c, val })}
                    onMouseLeave={() => setHoveredCell(null)}
                    style={{ backgroundColor: bg }}
                    className="aspect-square w-full cursor-crosshair"
                  />
                );
              })
            )}
          </div>

          {hoveredCell && (
            <div className="font-mono text-[10px] text-[#94A3B8]">
              K[{hoveredCell.r}, {hoveredCell.c}] ={' '}
              <span className="text-[#F1F5F9]">
                {(hoveredCell.val / 1e6).toFixed(2)} MN/m
              </span>
            </div>
          )}
        </div>
      )}

      <details className="rounded border border-[#283544] bg-[#111820] p-2.5">
        <summary className="cursor-pointer text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]">
          How is this calculated?
        </summary>
        <div className="mt-2 space-y-2 text-[11px] text-[#94A3B8]">
          <MathFormula
            block
            tex="k = \frac{AE}{L}\begin{bmatrix} c^2 & cs & -c^2 & -cs \\ cs & s^2 & -cs & -s^2 \\ -c^2 & -cs & c^2 & cs \\ -cs & -s^2 & cs & s^2 \end{bmatrix}"
          />
          <p>
            Individual element matrices are singular; boundary conditions are applied to form the reduced stiffness matrix <MathFormula tex="K_{\text{red}}" />.
          </p>
        </div>
      </details>
    </div>
  );
};
