import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { MathFormula } from '../mathematics/MathFormula';

const CHAPTERS = [
  {
    presenter: 'Student 1 · Scalars & Vectors',
    title: '1. Understanding Force Vectors',
    formula: 'F_x = F\\cos\\theta, \\quad F_y = F\\sin\\theta',
    demo: 'Increase force magnitude from 100 kN to 200 kN and rotate the angle θ.',
    observation:
      'A scalar only scales the arrow length; a vector encodes both magnitude and direction, decomposing into horizontal (blue) and vertical (green) components.',
  },
  {
    presenter: 'Student 2 · Vector Spaces & Basis',
    title: '2. Understanding Structural Constraints',
    formula: '\\mathbf{e}_1 = (1, 0), \\quad \\mathbf{e}_2 = (0, 1)',
    demo: 'Switch node N1 or N5 between Pin, Roller, and Free support.',
    observation:
      'Pin supports remove both basis directions (0 free DOFs); horizontal rollers remove e₂ (1 free DOF). Supports define the dimension of the free displacement space.',
  },
  {
    presenter: 'Student 3 · Matrices & Stiffness',
    title: '3. Converting Structures into Matrices',
    formula: 'k = \\frac{AE}{L}\\begin{bmatrix} c^2 & cs & -c^2 & -cs \\\\ cs & s^2 & -cs & -s^2 \\\\ -c^2 & -cs & c^2 & cs \\\\ -cs & -s^2 & cs & s^2 \\end{bmatrix}',
    demo: 'Select a member, change its material or cross-sectional area A, and inspect the K_red heatmap.',
    observation:
      'Each 4×4 element stiffness matrix maps into the 2N×2N global stiffness matrix; boundary conditions yield the solvable reduced stiffness matrix K_red.',
  },
  {
    presenter: 'Student 4 · Rank-Nullity Theorem',
    title: '4. Understanding Rank and Stability',
    formula: '\\text{Rank}(K_{\\text{red}}) + \\text{Nullity}(K_{\\text{red}}) = n',
    demo: 'Disable a diagonal brace (e.g., M11) and observe Rank(K) drop and Nullity rise.',
    observation:
      'When Rank(K_red) < n, Nullity > 0 indicates a zero-stiffness mechanism. The solver halts static analysis and animates the calculated null-space mode.',
  },
  {
    presenter: 'Student 5 · Linear Systems',
    title: '5. Solving Structural Equations',
    formula: 'K_{\\text{red}} U_{\\text{red}} = F_{\\text{red}}',
    demo: 'Drive the vehicle across the span or increase vehicle load, and compare solvers.',
    observation:
      'Solving KU = F yields nodal displacements U, which determine axial tension (blue) and compression (red) in every truss member.',
  },
  {
    presenter: 'Student 6 · Eigenvalues & Eigenvectors',
    title: '6. Understanding Eigenvalues and Vibrations',
    formula: 'K_{\\text{red}}\\boldsymbol{\\phi} = \\lambda M_{\\text{red}}\\boldsymbol{\\phi}, \\quad f = \\frac{\\sqrt{\\lambda}}{2\\pi}',
    demo: 'Switch between Mode 1, Mode 2, and Mode 3 to compare frequencies and mode shapes.',
    observation:
      'Eigenvalues λ determine natural frequencies f, while eigenvectors φ define the physical vibration mode shapes.',
  },
];

export const PresentationOverlay: React.FC = () => {
  const {
    presentationMode,
    presentationChapter,
    setPresentationMode,
    setPresentationChapter,
    resetSimulation,
  } = useSimulationStore();

  useEffect(() => {
    if (!presentationMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setPresentationChapter(presentationChapter + 1);
      } else if (e.key === 'ArrowLeft') {
        setPresentationChapter(presentationChapter - 1);
      } else if (e.key === 'Escape') {
        setPresentationMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [presentationMode, presentationChapter, setPresentationChapter, setPresentationMode]);

  if (!presentationMode) return null;
  const chapter = CHAPTERS[presentationChapter];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
      <div className="pointer-events-auto w-full max-w-2xl rounded border border-[#3B82F6]/50 bg-[#111820]/95 p-4 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="rounded bg-[#3B82F6]/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#60A5FA]">
              {chapter.presenter}
            </span>
            <span className="font-mono text-[10px] text-[#64748B]">
              Chapter {presentationChapter + 1} / 6
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={resetSimulation}
              title="Reset Experiment"
              className="flex items-center gap-1 rounded border border-[#283544] bg-[#141C25] px-2 py-1 text-[10px] text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
            <button
              onClick={() => setPresentationMode(false)}
              title="Exit Presentation"
              className="rounded p-1 text-[#94A3B8] hover:bg-[#1A2430] hover:text-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <h3 className="mt-1.5 text-base font-semibold text-[#F1F5F9]">{chapter.title}</h3>
        <div className="my-2 rounded border border-[#283544] bg-[#0B1016] px-3 py-2 text-xs text-[#F1F5F9]">
          <MathFormula block tex={chapter.formula} />
        </div>
        <div className="space-y-1 text-xs">
          <p className="text-[#F1F5F9]">
            <span className="font-semibold text-[#38BDF8]">Live Demo: </span>
            {chapter.demo}
          </p>
          <p className="text-[#94A3B8]">{chapter.observation}</p>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <button
            onClick={() => setPresentationChapter(presentationChapter - 1)}
            disabled={presentationChapter === 0}
            className="flex items-center gap-1 rounded border border-[#283544] bg-[#141C25] px-3 py-1 text-xs text-[#F1F5F9] disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>
          <button
            onClick={() => setPresentationChapter(presentationChapter + 1)}
            disabled={presentationChapter === 5}
            className="flex items-center gap-1 rounded bg-[#3B82F6] px-3 py-1 text-xs font-medium text-white disabled:opacity-40"
          >
            <span>Next Chapter</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
