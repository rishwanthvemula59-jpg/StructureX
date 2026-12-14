import React from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useSimulationStore } from '../store/useSimulationStore';
import { BridgeScene } from '../simulation/BridgeScene';
import type { ModuleId } from '../types/structural';

const MODULES_OVERVIEW: { id: ModuleId; num: string; title: string; concept: string }[] = [
  { id: 'geometry', num: '01', title: 'Bridge Geometry', concept: 'Scalars, Vectors & Force Decomposition' },
  { id: 'supports', num: '02', title: 'Structural Supports', concept: 'Vector Spaces, Basis & Dimension' },
  { id: 'matrices', num: '03', title: 'Matrix Analysis', concept: 'Element & Global Stiffness Matrices' },
  { id: 'stability', num: '04', title: 'Structural Stability', concept: 'Linear Transformations & Rank-Nullity' },
  { id: 'load-analysis', num: '05', title: 'Load Analysis', concept: 'Systems of Linear Equations KU = F' },
  { id: 'vibration', num: '06', title: 'Vibration Analysis', concept: 'Eigenvalues & Mode Shapes' },
];

export const LandingPage: React.FC = () => {
  const { setAppPage, setActiveModule } = useSimulationStore();

  const launchModule = (id: ModuleId) => {
    setActiveModule(id);
    setAppPage('workspace');
  };

  return (
    <div className="min-h-screen bg-[#0B1016] text-[#F1F5F9]">
      {/* Minimal Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#283544]/80 bg-[#0B1016]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#3B82F6]" />
            <span>StructureX</span>
          </div>

          <nav className="hidden items-center gap-7 text-xs text-[#94A3B8] md:flex">
            <a href="#overview" className="hover:text-[#F1F5F9]">
              Overview
            </a>
            <a href="#modules" className="hover:text-[#F1F5F9]">
              Mathematical Modules
            </a>
            <button
              onClick={() => setAppPage('workspace')}
              className="hover:text-[#F1F5F9]"
            >
              Simulation
            </button>
          </nav>

          <button
            onClick={() => setAppPage('workspace')}
            className="flex items-center gap-1.5 rounded bg-[#3B82F6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2563EB]"
          >
            <span>Launch Simulator</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Hero Section with Live 3D Bridge */}
      <section id="overview" className="relative h-[82vh] min-h-[560px] w-full overflow-hidden border-b border-[#283544]">
        <div className="absolute inset-0">
          <BridgeScene />
        </div>

        {/* Subtle gradient overlay for text legibility */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1016]/90 via-[#0B1016]/45 to-transparent" />

        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-center px-6">
          <div className="max-w-xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded border border-[#283544] bg-[#111820]/90 px-2.5 py-1 font-mono text-[11px] text-[#38BDF8]">
              <span>2D PIN-JOINTED WARREN TRUSS</span>
              <span className="text-[#283544]">|</span>
              <span>SI UNITS</span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-[#F1F5F9] sm:text-5xl">
              Engineering Structures Through Mathematics.
            </h1>

            <p className="text-sm leading-relaxed text-[#94A3B8] sm:text-base">
              An interactive structural simulation platform that transforms linear algebra into real-world engineering experiences.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => setAppPage('workspace')}
                className="flex items-center gap-2 rounded bg-[#3B82F6] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2563EB]"
              >
                <span>Launch Simulator</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#modules"
                className="flex items-center gap-2 rounded border border-[#283544] bg-[#111820]/90 px-5 py-2.5 text-xs font-semibold text-[#F1F5F9] hover:border-[#3B82F6]"
              >
                <span>Explore Mathematics</span>
                <ChevronDown className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Six Mathematical Modules */}
      <section id="modules" className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-8">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#3B82F6]">
            Six Interconnected Modules
          </div>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#F1F5F9]">
            One Shared Structural Model
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES_OVERVIEW.map((m) => (
            <button
              key={m.id}
              onClick={() => launchModule(m.id)}
              className="group rounded border border-[#283544] bg-[#111820] p-4 text-left transition-colors hover:border-[#3B82F6] hover:bg-[#141C25]"
            >
              <div className="flex items-center justify-between font-mono text-[11px] text-[#64748B]">
                <span>MODULE {m.num}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#64748B] transition-transform group-hover:translate-x-0.5 group-hover:text-[#3B82F6]" />
              </div>
              <div className="mt-2 text-sm font-semibold text-[#F1F5F9]">{m.title}</div>
              <div className="mt-1 text-xs text-[#94A3B8]">{m.concept}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
