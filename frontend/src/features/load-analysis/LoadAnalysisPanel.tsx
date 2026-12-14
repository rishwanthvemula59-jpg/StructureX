import React from 'react';
import { Pause, Play } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import type { SolverType } from '../../types/structural';
import { MathFormula } from '../../components/mathematics/MathFormula';

export const LoadAnalysisPanel: React.FC = () => {
  const {
    model,
    staticResult,
    deformationScale,
    vehiclePlaying,
    activeSolver,
    solverComparison,
    setDeformationScale,
    updateVehicleLoad,
    updateVehiclePosition,
    setVehiclePlaying,
    setActiveSolver,
    runSolverComparison,
  } = useSimulationStore();

  const vehicleLoadKN = (model.load_case?.vehicle_load ?? 120000) / 1000;
  const vehiclePos = model.load_case?.vehicle_position ?? 12;

  return (
    <div className="space-y-4 text-xs">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Module 05 · Linear Systems KU = F
        </div>
        <h3 className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
          Load & Deformation Analysis
        </h3>
      </div>

      {/* Vehicle Controls */}
      <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#F1F5F9]">
            Quasi-Static Moving Load
          </span>
          <button
            onClick={() => setVehiclePlaying(!vehiclePlaying)}
            className="flex items-center gap-1 rounded bg-[#3B82F6] px-2 py-1 text-[10px] font-medium text-white hover:bg-[#2563EB]"
          >
            {vehiclePlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{vehiclePlaying ? 'Pause' : 'Drive'}</span>
          </button>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#94A3B8]">Vehicle Load</span>
            <span className="font-mono text-[#F5B942]">{vehicleLoadKN.toFixed(0)} kN</span>
          </div>
          <input
            type="range"
            min={0}
            max={400}
            step={10}
            value={vehicleLoadKN}
            onChange={(e) => updateVehicleLoad(Number(e.target.value) * 1000)}
            className="w-full accent-[#F5B942]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#94A3B8]">Vehicle Position (x)</span>
            <span className="font-mono text-[#F1F5F9]">{vehiclePos.toFixed(1)} m</span>
          </div>
          <input
            type="range"
            min={0}
            max={24}
            step={0.5}
            value={vehiclePos}
            onChange={(e) => updateVehiclePosition(Number(e.target.value))}
            className="w-full accent-[#3B82F6]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#94A3B8]">Deformation Scale</span>
            <span className="font-mono text-[#38BDF8]">{deformationScale}×</span>
          </div>
          <input
            type="range"
            min={1}
            max={250}
            step={5}
            value={deformationScale}
            onChange={(e) => setDeformationScale(Number(e.target.value))}
            className="w-full accent-[#38BDF8]"
          />
        </div>
      </div>

      {/* Solver Selection & Results */}
      <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-[#94A3B8]">Linear Solver</span>
          <select
            value={activeSolver}
            onChange={(e) => setActiveSolver(e.target.value as SolverType)}
            className="rounded border border-[#283544] bg-[#0B1016] px-2 py-1 font-mono text-[11px] text-[#F1F5F9]"
          >
            <option value="numpy">NumPy (LAPACK)</option>
            <option value="gaussian">Gaussian Elimination</option>
            <option value="lu">LU Decomposition</option>
          </select>
        </div>

        {staticResult && staticResult.is_solvable && (
          <div className="grid grid-cols-2 gap-2 border-t border-[#283544] pt-2 font-mono text-[11px]">
            <div>
              <span className="text-[#64748B]">Max δ:</span>
              <div className="text-[#F1F5F9]">
                {(staticResult.max_displacement * 1000).toFixed(3)} mm
              </div>
            </div>
            <div>
              <span className="text-[#64748B]">Residual ||F-KU||:</span>
              <div className="text-[#34D399]">
                {staticResult.residual_norm.toExponential(2)}
              </div>
            </div>
          </div>
        )}

        <button
          onClick={runSolverComparison}
          className="w-full rounded border border-[#283544] bg-[#0B1016] py-1.5 text-[11px] text-[#94A3B8] hover:border-[#3B82F6] hover:text-[#F1F5F9]"
        >
          Compare Direct & Iterative Solvers
        </button>

        {solverComparison && (
          <div className="space-y-1 border-t border-[#283544] pt-2 font-mono text-[10px]">
            {solverComparison.results.map((r) => (
              <div key={r.solver} className="flex items-center justify-between">
                <span className="text-[#94A3B8]">{r.solver}</span>
                <span className={r.converged ? 'text-[#34D399]' : 'text-[#EF6262]'}>
                  {r.converged
                    ? `${r.execution_time_ms.toFixed(2)} ms`
                    : 'Diverged'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Color Legend */}
      <div className="flex items-center justify-between rounded border border-[#283544] bg-[#141C25] px-2.5 py-2 text-[11px]">
        <span className="flex items-center gap-1.5 text-[#38BDF8]">
          <span className="h-2 w-2 rounded-full bg-[#38BDF8]" /> Tension (+)
        </span>
        <span className="flex items-center gap-1.5 text-[#EF6262]">
          <span className="h-2 w-2 rounded-full bg-[#EF6262]" /> Compression (−)
        </span>
      </div>

      <details className="rounded border border-[#283544] bg-[#111820] p-2.5">
        <summary className="cursor-pointer text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]">
          How is this calculated?
        </summary>
        <div className="mt-2 space-y-2 text-[11px] text-[#94A3B8]">
          <MathFormula block tex="K_{\text{red}} U_{\text{red}} = F_{\text{red}}" />
          <p>
            Solving for nodal displacements <MathFormula tex="U" /> yields axial member forces{' '}
            <MathFormula tex="N = \frac{AE}{L}[-c, -s, c, s]\,u_e" />.
          </p>
        </div>
      </details>
    </div>
  );
};
