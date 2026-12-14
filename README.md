# StructureX — Interactive Bridge Design & Structural Engineering Simulation Platform

**Tagline:** *Where Mathematics Meets Structural Engineering.*

StructureX is an interactive 3D structural engineering simulation platform demonstrating how linear algebra is applied to 2D pin-jointed truss bridge design, stability, load distribution, deformation, and vibration analysis.

## Six Mathematical Modules

1. **Module 01 — Bridge Geometry & Force Vectors** (`Scalars & Vectors`): Node coordinates, member direction vectors, lengths, and force vector decomposition ($F_x = F\cos\theta$, $F_y = F\sin\theta$).
2. **Module 02 — Structural Supports, Basis & Dimension** (`Vector Spaces, Basis & Dimension`): Pin, roller, and free-node constraints removing standard basis vectors $\mathbf{e}_1 = (1,0)$ and $\mathbf{e}_2 = (0,1)$.
3. **Module 03 — Matrix Analysis** (`Matrices, Determinants & Inverses`): $4 \times 4$ element stiffness matrices, $2N \times 2N$ global stiffness assembly, boundary condition reduction, and interactive matrix heatmap.
4. **Module 04 — Structural Stability & Rank-Nullity** (`Linear Transformations & Rank-Nullity`): SVD-based numerical rank, nullity ($\text{Rank}(K) + \text{Nullity}(K) = n$), and null-space mechanism detection.
5. **Module 05 — Load & Deformation Analysis** (`Systems of Linear Equations`): Solving $K_{\text{red}} U_{\text{red}} = F_{\text{red}}$ using NumPy, Gaussian elimination with partial pivoting, LU decomposition, and iterative solver comparison, with quasi-static moving vehicle loads.
6. **Module 06 — Eigenvalues & Vibration Analysis** (`Eigenvalues & Eigenvectors`): Generalized eigenvalue problem $K_{\text{red}}\boldsymbol{\phi} = \lambda M_{\text{red}}\boldsymbol{\phi}$ for natural frequencies $f = \sqrt{\lambda}/(2\pi)$ and animated mode shapes.

## Local Development Setup

### Backend (Python / FastAPI)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
PYTHONPATH=. uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```bash
cd backend
PYTHONPATH=. .venv/bin/pytest -v
```

### Frontend (React / TypeScript / Vite / Three.js)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Known Limitations & Assumptions
- Educational structural engineering simulator; not a certified structural design tool.
- Assumes linear elasticity, small displacements, ideal pin joints, and axial truss members.
- Nonlinear collapse, buckling, fatigue, and full 3D finite element analysis are outside the current scope.
