from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.core.constraint_engine import analyze_supports
from app.core.geometry_engine import analyze_geometry
from app.core.linear_solver import compare_solvers, solve_static
from app.core.modal_solver import solve_modal
from app.core.rank_engine import analyze_stability
from app.core.stiffness_engine import assemble_matrices
from app.core.validation import StructuralValidationError
from app.schemas.structural import (
    GeometryAnalyzeResponse,
    MatricesAssembleResponse,
    ModalAnalysisResponse,
    SolverComparisonResponse,
    StabilityAnalyzeResponse,
    StaticAnalysisRequest,
    StaticAnalysisResponse,
    StructuralModel,
    SupportsAnalyzeResponse,
)

router = APIRouter(prefix="/api")


@router.get("/health")
def health_check() -> dict:
    return {"status": "ok", "service": "StructureX Mathematical Engine"}


@router.post("/geometry/analyze", response_model=GeometryAnalyzeResponse)
def api_geometry_analyze(model: StructuralModel) -> GeometryAnalyzeResponse:
    try:
        return analyze_geometry(model)
    except StructuralValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/supports/analyze", response_model=SupportsAnalyzeResponse)
def api_supports_analyze(model: StructuralModel) -> SupportsAnalyzeResponse:
    try:
        return analyze_supports(model)
    except StructuralValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/matrices/assemble", response_model=MatricesAssembleResponse)
def api_matrices_assemble(model: StructuralModel) -> MatricesAssembleResponse:
    try:
        return assemble_matrices(model)
    except StructuralValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/stability/analyze", response_model=StabilityAnalyzeResponse)
def api_stability_analyze(model: StructuralModel) -> StabilityAnalyzeResponse:
    try:
        return analyze_stability(model)
    except StructuralValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/analysis/static", response_model=StaticAnalysisResponse)
def api_static_analysis(req: StaticAnalysisRequest) -> StaticAnalysisResponse:
    try:
        return solve_static(req.model, solver=req.solver)
    except StructuralValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/analysis/modal", response_model=ModalAnalysisResponse)
def api_modal_analysis(model: StructuralModel) -> ModalAnalysisResponse:
    try:
        return solve_modal(model)
    except StructuralValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/analysis/compare-solvers", response_model=SolverComparisonResponse)
def api_compare_solvers(model: StructuralModel) -> SolverComparisonResponse:
    try:
        return compare_solvers(model)
    except StructuralValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
