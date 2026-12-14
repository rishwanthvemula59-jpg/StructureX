import React from 'react';
import { Pause, Play } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { MathFormula } from '../../components/mathematics/MathFormula';

export const VibrationPanel: React.FC = () => {
  const {
    modalResult,
    activeModeIndex,
    vibrationPlaying,
    vibrationSpeed,
    vibrationAmplitude,
    setActiveModeIndex,
    setVibrationPlaying,
    setVibrationSpeed,
    setVibrationAmplitude,
  } = useSimulationStore();

  const activeMode = modalResult?.modes[activeModeIndex];

  return (
    <div className="space-y-4 text-xs">
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
          Module 06 · Eigenvalues & Eigenvectors
        </div>
        <h3 className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
          Natural Frequencies & Mode Shapes
        </h3>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((idx) => {
          const mode = modalResult?.modes[idx];
          const active = activeModeIndex === idx;
          return (
            <button
              key={idx}
              onClick={() => setActiveModeIndex(idx)}
              className={`rounded border p-2 text-left transition-colors ${
                active
                  ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#F1F5F9]'
                  : 'border-[#283544] bg-[#141C25] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <div className="text-[10px] text-[#64748B]">Mode {idx + 1}</div>
              <div className="font-mono text-xs font-semibold text-[#38BDF8]">
                {mode ? `${mode.frequency_hz.toFixed(2)} Hz` : '—'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Mode Details */}
      {activeMode && (
        <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2 font-mono text-[11px]">
          <div className="flex justify-between">
            <span className="text-[#94A3B8]">Eigenvalue (λ):</span>
            <span className="text-[#F1F5F9]">{activeMode.eigenvalue.toExponential(3)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94A3B8]">Angular Freq (ω):</span>
            <span className="text-[#F1F5F9]">{activeMode.angular_frequency.toFixed(2)} rad/s</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94A3B8]">Natural Freq (f):</span>
            <span className="text-[#38BDF8]">{activeMode.frequency_hz.toFixed(3)} Hz</span>
          </div>
        </div>
      )}

      {/* Animation Controls */}
      <div className="rounded border border-[#283544] bg-[#141C25] p-2.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#F1F5F9]">
            Mode Shape Animation
          </span>
          <button
            onClick={() => setVibrationPlaying(!vibrationPlaying)}
            className="flex items-center gap-1 rounded bg-[#3B82F6] px-2 py-1 text-[10px] font-medium text-white hover:bg-[#2563EB]"
          >
            {vibrationPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{vibrationPlaying ? 'Pause' : 'Play'}</span>
          </button>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#94A3B8]">Visual Amplitude</span>
            <span className="font-mono text-[#F1F5F9]">{vibrationAmplitude.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1.5}
            step={0.05}
            value={vibrationAmplitude}
            onChange={(e) => setVibrationAmplitude(Number(e.target.value))}
            className="w-full accent-[#3B82F6]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="text-[#94A3B8]">Playback Speed</span>
            <span className="font-mono text-[#F1F5F9]">{vibrationSpeed.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0.2}
            max={2.5}
            step={0.1}
            value={vibrationSpeed}
            onChange={(e) => setVibrationSpeed(Number(e.target.value))}
            className="w-full accent-[#3B82F6]"
          />
        </div>
      </div>

      <details className="rounded border border-[#283544] bg-[#111820] p-2.5">
        <summary className="cursor-pointer text-[11px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]">
          How is this calculated?
        </summary>
        <div className="mt-2 space-y-2 text-[11px] text-[#94A3B8]">
          <MathFormula block tex="K_{\text{red}}\boldsymbol{\phi} = \lambda M_{\text{red}}\boldsymbol{\phi}" />
          <MathFormula block tex="f = \frac{\sqrt{\lambda}}{2\pi}" />
        </div>
      </details>
    </div>
  );
};
