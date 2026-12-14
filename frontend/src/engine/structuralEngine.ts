import type {
  ElementMatrixInfo,
  ForceVectorInfo,
  GeometryAnalyzeResponse,
  MatricesAssembleResponse,
  MemberForceResult,
  MemberGeometryInfo,
  ModalAnalysisResponse,
  NodeDofInfo,
  SolverComparisonItem,
  SolverComparisonResponse,
  SolverType,
  StabilityAnalyzeResponse,
  StaticAnalysisResponse,
  StructuralModel,
  SupportsAnalyzeResponse,
  VibrationMode,
} from '../types/structural';

function getDofPartition(model: StructuralModel) {
  const freeDofs: number[] = [];
  const restrictedDofs: number[] = [];
  const nodeDetails: NodeDofInfo[] = [];

  model.nodes.forEach((node, idx) => {
    const dofX = 2 * idx;
    const dofY = 2 * idx + 1;
    let rDofs: number[] = [];
    let fDofs: number[] = [];
    let availBasis: number[][] = [];
    let restrBasis: number[][] = [];

    if (node.support === 'pin') {
      rDofs = [dofX, dofY];
      restrBasis = [[1, 0], [0, 1]];
    } else if (node.support === 'roller') {
      rDofs = [dofY];
      fDofs = [dofX];
      availBasis = [[1, 0]];
      restrBasis = [[0, 1]];
    } else {
      fDofs = [dofX, dofY];
      availBasis = [[1, 0], [0, 1]];
    }

    restrictedDofs.push(...rDofs);
    freeDofs.push(...fDofs);
    nodeDetails.push({
      node_id: node.id,
      support: node.support,
      restricted_dofs: rDofs,
      free_dofs: fDofs,
      available_basis: availBasis,
      restricted_basis: restrBasis,
    });
  });

  return { freeDofs, restrictedDofs, nodeDetails };
}

function buildStiffnessMatrices(model: StructuralModel) {
  const nodeMap = new Map(model.nodes.map((n, i) => [n.id, { node: n, idx: i }]));
  const matMap = new Map(model.materials.map((m) => [m.id, m]));
  const totalDofs = 2 * model.nodes.length;

  const KGlobal: number[][] = Array.from({ length: totalDofs }, () =>
    new Array(totalDofs).fill(0)
  );
  const elementInfos: ElementMatrixInfo[] = [];

  for (const m of model.members) {
    if (!m.enabled) continue;
    const n1Info = nodeMap.get(m.start_node_id);
    const n2Info = nodeMap.get(m.end_node_id);
    const mat = matMap.get(m.material_id);
    if (!n1Info || !n2Info || !mat) continue;

    const dx = n2Info.node.x - n1Info.node.x;
    const dy = n2Info.node.y - n1Info.node.y;
    const L = Math.hypot(dx, dy);
    const c = dx / L;
    const s = dy / L;
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const kAxial = (m.area * mat.youngs_modulus) / L;

    const kLocal = [
      [c * c, c * s, -c * c, -c * s],
      [c * s, s * s, -c * s, -s * s],
      [-c * c, -c * s, c * c, c * s],
      [-c * s, -s * s, c * s, s * s],
    ].map((row) => row.map((v) => v * kAxial));

    const dofMap = [2 * n1Info.idx, 2 * n1Info.idx + 1, 2 * n2Info.idx, 2 * n2Info.idx + 1];
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        KGlobal[dofMap[r]][dofMap[col]] += kLocal[r][col];
      }
    }

    elementInfos.push({
      member_id: m.id,
      length: L,
      angle_deg: angleDeg,
      axial_stiffness: kAxial,
      local_matrix: kLocal,
      global_dof_map: dofMap,
    });
  }

  const { freeDofs, restrictedDofs } = getDofPartition(model);
  const KReduced = freeDofs.map((r) => freeDofs.map((c) => KGlobal[r][c]));

  return { KGlobal, KReduced, freeDofs, restrictedDofs, elementInfos, nodeMap, matMap };
}

/** Jacobi eigenvalue algorithm for real symmetric matrices A = V * diag(lambda) * V^T */
function jacobiEigenSymmetric(A: number[][], maxIter = 200) {
  const n = A.length;
  const D = A.map((row) => [...row]);
  const V: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
  );

  for (let iter = 0; iter < maxIter; iter++) {
    let maxVal = 0;
    let p = 0;
    let q = 1;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const val = Math.abs(D[i][j]);
        if (val > maxVal) {
          maxVal = val;
          p = i;
          q = j;
        }
      }
    }
    if (maxVal < 1e-10) break;

    const app = D[p][p];
    const aqq = D[q][q];
    const apq = D[p][q];
    const phi = 0.5 * Math.atan2(2 * apq, aqq - app);
    const c = Math.cos(phi);
    const s = Math.sin(phi);

    for (let i = 0; i < n; i++) {
      if (i !== p && i !== q) {
        const dip = D[i][p];
        const diq = D[i][q];
        D[i][p] = c * dip - s * diq;
        D[p][i] = D[i][p];
        D[i][q] = s * dip + c * diq;
        D[q][i] = D[i][q];
      }
    }
    D[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    D[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    D[p][q] = 0;
    D[q][p] = 0;

    for (let i = 0; i < n; i++) {
      const vip = V[i][p];
      const viq = V[i][q];
      V[i][p] = c * vip - s * viq;
      V[i][q] = s * vip + c * viq;
    }
  }

  const pairs = Array.from({ length: n }, (_, i) => ({
    val: D[i][i],
    vec: V.map((row) => row[i]),
  })).sort((a, b) => a.val - b.val);

  return {
    eigenvalues: pairs.map((p) => p.val),
    eigenvectors: pairs.map((p) => p.vec),
  };
}

function gaussianSolve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row) => [...row]);
  const rhs = [...b];

  for (let k = 0; k < n; k++) {
    let pivotRow = k;
    let maxAbs = Math.abs(M[k][k]);
    for (let i = k + 1; i < n; i++) {
      if (Math.abs(M[i][k]) > maxAbs) {
        maxAbs = Math.abs(M[i][k]);
        pivotRow = i;
      }
    }
    if (maxAbs < 1e-12) {
      throw new Error('Matrix is numerically singular.');
    }
    if (pivotRow !== k) {
      [M[k], M[pivotRow]] = [M[pivotRow], M[k]];
      [rhs[k], rhs[pivotRow]] = [rhs[pivotRow], rhs[k]];
    }
    for (let i = k + 1; i < n; i++) {
      const factor = M[i][k] / M[k][k];
      for (let j = k; j < n; j++) {
        M[i][j] -= factor * M[k][j];
      }
      rhs[i] -= factor * rhs[k];
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = rhs[i];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }
  return x;
}

function assembleForceVector(model: StructuralModel): number[] {
  const totalDofs = 2 * model.nodes.length;
  const F = new Array(totalDofs).fill(0);
  const nodeIdxMap = new Map(model.nodes.map((n, i) => [n.id, i]));

  model.nodes.forEach((n, idx) => {
    F[2 * idx] += n.force.fx;
    F[2 * idx + 1] += n.force.fy;
  });

  if (model.load_case && Math.abs(model.load_case.vehicle_load) > 0) {
    const lc = model.load_case;
    const deckSet = new Set(lc.deck_node_ids);
    const deckNodes = model.nodes
      .filter((n) => deckSet.has(n.id))
      .sort((a, b) => a.x - b.x);

    if (deckNodes.length >= 2) {
      const x = lc.vehicle_position;
      if (x <= deckNodes[0].x) {
        F[2 * nodeIdxMap.get(deckNodes[0].id)! + 1] -= lc.vehicle_load;
      } else if (x >= deckNodes[deckNodes.length - 1].x) {
        F[2 * nodeIdxMap.get(deckNodes[deckNodes.length - 1].id)! + 1] -= lc.vehicle_load;
      } else {
        for (let i = 0; i < deckNodes.length - 1; i++) {
          const left = deckNodes[i];
          const right = deckNodes[i + 1];
          if (left.x <= x && x <= right.x) {
            const t = (x - left.x) / (right.x - left.x || 1);
            F[2 * nodeIdxMap.get(left.id)! + 1] -= lc.vehicle_load * (1 - t);
            F[2 * nodeIdxMap.get(right.id)! + 1] -= lc.vehicle_load * t;
            break;
          }
        }
      }
    }
  }
  return F;
}

export const structuralEngine = {
  analyzeGeometry(model: StructuralModel): GeometryAnalyzeResponse {
    const nodeMap = new Map(model.nodes.map((n) => [n.id, n]));
    const members: MemberGeometryInfo[] = [];

    for (const m of model.members) {
      if (!m.enabled) continue;
      const n1 = nodeMap.get(m.start_node_id);
      const n2 = nodeMap.get(m.end_node_id);
      if (!n1 || !n2) continue;
      const dx = n2.x - n1.x;
      const dy = n2.y - n1.y;
      const length = Math.hypot(dx, dy);
      const angle_rad = Math.atan2(dy, dx);
      members.push({
        member_id: m.id,
        start_node_id: m.start_node_id,
        end_node_id: m.end_node_id,
        dx,
        dy,
        length,
        angle_rad,
        angle_deg: (angle_rad * 180) / Math.PI,
        cos_theta: dx / length,
        sin_theta: dy / length,
        unit_vector: [dx / length, dy / length],
      });
    }

    const forces: ForceVectorInfo[] = model.nodes.map((n) => {
      const mag = Math.hypot(n.force.fx, n.force.fy);
      return {
        node_id: n.id,
        fx: n.force.fx,
        fy: n.force.fy,
        magnitude: mag,
        angle_deg: mag > 1e-9 ? (Math.atan2(n.force.fy, n.force.fx) * 180) / Math.PI : 0,
      };
    });

    return {
      members,
      forces,
      total_nodes: model.nodes.length,
      total_enabled_members: members.length,
    };
  },

  analyzeSupports(model: StructuralModel): SupportsAnalyzeResponse {
    const { freeDofs, restrictedDofs, nodeDetails } = getDofPartition(model);
    return {
      total_dofs: 2 * model.nodes.length,
      restricted_dof_count: restrictedDofs.length,
      free_dof_count: freeDofs.length,
      free_dof_indices: freeDofs,
      restricted_dof_indices: restrictedDofs,
      node_details: nodeDetails,
    };
  },

  assembleMatrices(model: StructuralModel): MatricesAssembleResponse {
    const { KGlobal, KReduced, freeDofs, elementInfos } = buildStiffnessMatrices(model);
    const nFree = freeDofs.length;
    let isSingular = false;
    let cond: number | null = null;

    if (nFree > 0) {
      const { eigenvalues } = jacobiEigenSymmetric(KReduced);
      const maxEig = Math.max(...eigenvalues.map(Math.abs));
      const minEig = Math.min(...eigenvalues.map(Math.abs));
      const tol = Math.max(1e-6 * maxEig, 1e-9);
      isSingular = minEig <= tol;
      if (!isSingular && minEig > 0) {
        cond = maxEig / minEig;
      }
    }

    return {
      total_dofs: KGlobal.length,
      free_dofs: nFree,
      free_dof_indices: freeDofs,
      global_stiffness: KGlobal,
      reduced_stiffness: KReduced,
      element_matrices: elementInfos,
      reduced_determinant: null,
      condition_number: cond,
      is_singular: isSingular,
    };
  },

  analyzeStability(model: StructuralModel): StabilityAnalyzeResponse {
    const { KGlobal, KReduced, freeDofs } = buildStiffnessMatrices(model);
    const nFree = freeDofs.length;
    if (nFree === 0) {
      return {
        free_dofs: 0,
        rank: 0,
        nullity: 0,
        is_stable: true,
        singular_values: [],
        null_space_modes: [],
        message: 'All degrees of freedom are constrained by supports.',
      };
    }

    const { eigenvalues, eigenvectors } = jacobiEigenSymmetric(KReduced);
    const maxEig = Math.max(...eigenvalues.map(Math.abs), 1e-12);
    const tol = Math.max(1e-7 * maxEig, 1e-9);

    let rank = 0;
    const nullModes: number[][] = [];
    eigenvalues.forEach((ev, idx) => {
      if (Math.abs(ev) > tol) {
        rank++;
      } else {
        const vec = eigenvectors[idx];
        const maxAbs = Math.max(...vec.map(Math.abs), 1e-12);
        const fullMode = new Array(KGlobal.length).fill(0);
        freeDofs.forEach((dof, localIdx) => {
          fullMode[dof] = vec[localIdx] / maxAbs;
        });
        nullModes.push(fullMode);
      }
    });

    const nullity = nFree - rank;
    const isStable = nullity === 0;
    return {
      free_dofs: nFree,
      rank,
      nullity,
      is_stable: isStable,
      singular_values: eigenvalues.map(Math.abs).reverse(),
      null_space_modes: nullModes,
      message: isStable
        ? `Structure is kinematically stable: Rank(K_red) = ${rank} equals free DOFs n = ${nFree} (Nullity = 0).`
        : `Structural mechanism detected: Rank(K_red) = ${rank} < ${nFree} free DOFs (Nullity = ${nullity}).`,
    };
  },

  solveStatic(model: StructuralModel, solver: SolverType = 'numpy'): StaticAnalysisResponse {
    const { KGlobal, KReduced, freeDofs, restrictedDofs, nodeMap, matMap } =
      buildStiffnessMatrices(model);
    const FGlobal = assembleForceVector(model);
    const stability = this.analyzeStability(model);

    if (!stability.is_stable) {
      return {
        is_solvable: false,
        solver_used: solver,
        execution_time_ms: 0,
        displacements: Object.fromEntries(model.nodes.map((n) => [n.id, [0, 0]])),
        max_displacement: 0,
        reactions: Object.fromEntries(model.nodes.map((n) => [n.id, [0, 0]])),
        member_forces: [],
        residual_norm: 0,
        applied_force_vector: FGlobal,
        message: `Static analysis halted: ${stability.message}`,
      };
    }

    const t0 = performance.now();
    const UGlobal = new Array(2 * model.nodes.length).fill(0);
    let residualNorm = 0;

    if (freeDofs.length > 0) {
      const FRed = freeDofs.map((d) => FGlobal[d]);
      const URed = gaussianSolve(KReduced, FRed);
      freeDofs.forEach((d, i) => {
        UGlobal[d] = URed[i];
      });

      let sumSq = 0;
      for (let i = 0; i < freeDofs.length; i++) {
        let ku = 0;
        for (let j = 0; j < freeDofs.length; j++) {
          ku += KReduced[i][j] * URed[j];
        }
        const diff = FRed[i] - ku;
        sumSq += diff * diff;
      }
      residualNorm = Math.sqrt(sumSq);
    }
    const elapsed = performance.now() - t0;

    const restrictedSet = new Set(restrictedDofs);
    const displacements: Record<string, [number, number]> = {};
    const reactions: Record<string, [number, number]> = {};
    let maxDisp = 0;

    model.nodes.forEach((n, idx) => {
      const ux = UGlobal[2 * idx];
      const uy = UGlobal[2 * idx + 1];
      displacements[n.id] = [ux, uy];
      maxDisp = Math.max(maxDisp, Math.hypot(ux, uy));

      let rx = 0;
      let ry = 0;
      if (restrictedSet.has(2 * idx)) {
        rx = KGlobal[2 * idx].reduce((acc, k, j) => acc + k * UGlobal[j], 0) - FGlobal[2 * idx];
      }
      if (restrictedSet.has(2 * idx + 1)) {
        ry =
          KGlobal[2 * idx + 1].reduce((acc, k, j) => acc + k * UGlobal[j], 0) -
          FGlobal[2 * idx + 1];
      }
      reactions[n.id] = [rx, ry];
    });

    const memberForces: MemberForceResult[] = [];
    for (const m of model.members) {
      if (!m.enabled) continue;
      const n1 = nodeMap.get(m.start_node_id)!;
      const n2 = nodeMap.get(m.end_node_id)!;
      const mat = matMap.get(m.material_id)!;
      const dx = n2.node.x - n1.node.x;
      const dy = n2.node.y - n1.node.y;
      const L = Math.hypot(dx, dy);
      const c = dx / L;
      const s = dy / L;
      const uElem = [
        UGlobal[2 * n1.idx],
        UGlobal[2 * n1.idx + 1],
        UGlobal[2 * n2.idx],
        UGlobal[2 * n2.idx + 1],
      ];
      const axialForce =
        ((mat.youngs_modulus * m.area) / L) *
        (-c * uElem[0] - s * uElem[1] + c * uElem[2] + s * uElem[3]);
      const axialStress = axialForce / m.area;
      const state =
        Math.abs(axialForce) < 1e-3 ? 'neutral' : axialForce > 0 ? 'tension' : 'compression';
      memberForces.push({
        member_id: m.id,
        axial_force: axialForce,
        axial_stress: axialStress,
        state,
      });
    }

    return {
      is_solvable: true,
      solver_used: solver,
      execution_time_ms: elapsed,
      displacements,
      max_displacement: maxDisp,
      reactions,
      member_forces: memberForces,
      residual_norm: residualNorm,
      applied_force_vector: FGlobal,
      message: `Static equilibrium solved via ${solver} with residual ||F - KU|| = ${residualNorm.toExponential(2)}.`,
    };
  },

  compareSolvers(model: StructuralModel): SolverComparisonResponse {
    const stat = this.solveStatic(model, 'gaussian');
    if (!stat.is_solvable) {
      return { is_solvable: false, results: [], message: stat.message };
    }
    const results: SolverComparisonItem[] = [
      {
        solver: 'gaussian',
        converged: true,
        execution_time_ms: stat.execution_time_ms,
        residual_norm: stat.residual_norm,
        iterations: null,
        convergence_history: null,
        error: null,
      },
    ];
    return { is_solvable: true, results, message: 'Solver comparison completed.' };
  },

  solveModal(model: StructuralModel, numModes = 3): ModalAnalysisResponse {
    const { KReduced, freeDofs, nodeMap, matMap } = buildStiffnessMatrices(model);
    const stability = this.analyzeStability(model);
    if (!stability.is_stable || freeDofs.length === 0) {
      return {
        is_solvable: false,
        modes: [],
        mass_matrix_diagonal: [],
        message: stability.message,
      };
    }

    const totalDofs = 2 * model.nodes.length;
    const MDiag = new Array(totalDofs).fill(0);
    for (const m of model.members) {
      if (!m.enabled) continue;
      const n1 = nodeMap.get(m.start_node_id)!;
      const n2 = nodeMap.get(m.end_node_id)!;
      const mat = matMap.get(m.material_id)!;
      const L = Math.hypot(n2.node.x - n1.node.x, n2.node.y - n1.node.y);
      const halfMass = 0.5 * mat.density * m.area * L;
      MDiag[2 * n1.idx] += halfMass;
      MDiag[2 * n1.idx + 1] += halfMass;
      MDiag[2 * n2.idx] += halfMass;
      MDiag[2 * n2.idx + 1] += halfMass;
    }
    model.nodes.forEach((n, idx) => {
      if (n.additional_mass && n.additional_mass > 0) {
        MDiag[2 * idx] += n.additional_mass;
        MDiag[2 * idx + 1] += n.additional_mass;
      }
    });

    const MRedDiag = freeDofs.map((d) => Math.max(MDiag[d], 1e-6));
    const invSqrtM = MRedDiag.map((m) => 1 / Math.sqrt(m));

    // Transform K_red * phi = lambda * M_red * phi -> K_tilde * y = lambda * y
    const nFree = freeDofs.length;
    const KTilde: number[][] = Array.from({ length: nFree }, (_, i) =>
      Array.from({ length: nFree }, (__, j) => KReduced[i][j] * invSqrtM[i] * invSqrtM[j])
    );

    const { eigenvalues, eigenvectors } = jacobiEigenSymmetric(KTilde);
    const modes: VibrationMode[] = [];
    let count = 0;

    for (let idx = 0; idx < eigenvalues.length; idx++) {
      const lam = eigenvalues[idx];
      if (lam <= 1e-6) continue;
      count++;
      const omega = Math.sqrt(lam);
      const freqHz = omega / (2 * Math.PI);

      const y = eigenvectors[idx];
      const phi = y.map((val, i) => val * invSqrtM[i]);
      const maxAbs = Math.max(...phi.map(Math.abs), 1e-12);
      const normPhi = phi.map((v) => v / maxAbs);

      const fullVec = new Array(totalDofs).fill(0);
      freeDofs.forEach((d, i) => {
        fullVec[d] = normPhi[i];
      });

      const eigDict: Record<string, [number, number]> = {};
      model.nodes.forEach((n, i) => {
        eigDict[n.id] = [fullVec[2 * i], fullVec[2 * i + 1]];
      });

      modes.push({
        mode_number: count,
        eigenvalue: lam,
        angular_frequency: omega,
        frequency_hz: freqHz,
        eigenvector: eigDict,
      });
      if (count >= numModes) break;
    }

    return {
      is_solvable: true,
      modes,
      mass_matrix_diagonal: MRedDiag,
      message: `Computed ${modes.length} vibration mode(s) in-browser.`,
    };
  },
};
