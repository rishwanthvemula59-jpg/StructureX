import React, { useMemo } from 'react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { MathFormula } from '../../components/mathematics/MathFormula';

export const GeometryPanel: React.FC = () => {
  const {
    model,
    selectedNodeId,
    selectedMemberId,
    geometryResult,
    selectNode,
    updateNodeForce,
  } = useSimulationStore();

  const activeNode = useMemo(
    () => model.nodes.find((n) => n.id === selectedNodeId) ?? model.nodes[0],
    [model.nodes, selectedNodeId]
  );

  const activeMemberGeom = useMemo(
    () =>
      geometryResult?.members.find((m) => m.member_id === selectedMemberId) ??
      geometryResult?.members[0],
    [geometryResult, selectedMemberId]
  );

  const fx = activeNode?.force.fx ?? 0;
  const fy = activeNode?.force.fy ?? 0;
  const magKN = Math.hypot(fx, fy) / 1000;
  const angleDeg = magKN > 0.01 ? (Math.atan2(fy, fx) * 180) / Math.PI : -90;

  const handleMagOrAngle = (newMagKN: number, newAngleDeg: number) => {
    if (!activeNode) return;
    const rad = (newAngleDeg * Math.PI) / 180;
    const newFx = newMagKN * 1000 * Math.cos(rad);
    const newFy = newMagKN * 1000 * Math.sin(rad);
    updateNodeForce(activeNode.id, Math.round(newFx), Math.round(newFy));
  };

  return (
    <div className="space-y-4 text-xs">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Module 01 · Scalars & Vectors
        </div>
        <h3 className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
          Bridge Geometry & Force Vectors
        </h3>
        <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
          A scalar represents force magnitude, while a vector represents both magnitude and direction.
        </p>
      </div>

      {/* Node Selector & Force Vector Controls */}
      <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#94A3B8]">Selected Node</span>
          <select
            value={activeNode?.id}
            onChange={(e) => selectNode(e.target.value)}
            className="rounded border border-[#283544] bg-[#0B1016] px-2 py-1 font-mono text-[11px] text-[#F1F5F9]"
          >
            {model.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} ({n.x}, {n.y})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#94A3B8]">Force Magnitude (F)</span>
            <span className="font-mono text-[#F5B942]">{magKN.toFixed(1)} kN</span>
          </div>
          <input
            type="range"
            min={0}
            max={300}
            step={5}
            value={magKN}
            onChange={(e) => handleMagOrAngle(Number(e.target.value), angleDeg)}
            className="w-full accent-[#F5B942]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#94A3B8]">Direction Angle (θ)</span>
            <span className="font-mono text-[#F1F5F9]">{angleDeg.toFixed(0)}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            step={5}
            value={angleDeg}
            onChange={(e) => handleMagOrAngle(magKN, Number(e.target.value))}
            className="w-full accent-[#3B82F6]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[#283544] pt-2 font-mono text-[11px]">
          <div>
            <span className="text-[#3B82F6]">Fx = F cos θ:</span>
            <div className="text-[#F1F5F9]">{(fx / 1000).toFixed(2)} kN</div>
          </div>
          <div>
            <span className="text-[#34D399]">Fy = F sin θ:</span>
            <div className="text-[#F1F5F9]">{(fy / 1000).toFixed(2)} kN</div>
          </div>
        </div>
      </div>

      {/* Selected Member Vector */}
      {activeMemberGeom && (
        <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-1.5">
          <div className="text-[11px] font-medium text-[#F1F5F9]">
            Member {activeMemberGeom.member_id} ({activeMemberGeom.start_node_id} →{' '}
            {activeMemberGeom.end_node_id})
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-[#94A3B8]">
            <div>
              Δx: <span className="text-[#F1F5F9]">{activeMemberGeom.dx.toFixed(2)} m</span>
            </div>
            <div>
              Δy: <span className="text-[#F1F5F9]">{activeMemberGeom.dy.toFixed(2)} m</span>
            </div>
            <div>
              Length L: <span className="text-[#F1F5F9]">{activeMemberGeom.length.toFixed(3)} m</span>
            </div>
            <div>
              Angle θ: <span className="text-[#F1F5F9]">{activeMemberGeom.angle_deg.toFixed(1)}°</span>
            </div>
          </div>
        </div>
      )}

      {/* Mathematical Formulas */}
      <details className="rounded border border-[#283544] bg-[#111820] p-2.5">
        <summary className="cursor-pointer text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]">
          How is this calculated?
        </summary>
        <div className="mt-2 space-y-2 text-[11px] text-[#94A3B8]">
          <MathFormula block tex="L = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}" />
          <MathFormula block tex="F_x = F\cos\theta, \quad F_y = F\sin\theta" />
        </div>
      </details>
    </div>
  );
};
