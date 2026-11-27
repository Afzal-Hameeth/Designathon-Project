from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import JSONResponse

from database.models import Circular
from repositories import circular_repository, event_repository, obligation_repository
from routers.dependencies import get_circular_or_404, get_circular_service_dep
from schemas.circular_api import CircularOut, ClauseOut, EventOut, ObligationOut, SubmitCircularOut
from services.circulars.circular_service import CircularBusyError, CircularService

router = APIRouter(prefix="/api/circulars", tags=["circulars"])

PDF_SIGNATURE = b"%PDF-"


def _submit_response(circular: Circular, duplicate: bool, status_code: int) -> JSONResponse:
    body = SubmitCircularOut(
        circular=CircularOut.model_validate(circular),
        duplicate=duplicate,
        websocket=f"/ws/circulars/{circular.id}",
    )
    return JSONResponse(status_code=status_code, content=body.model_dump(mode="json"))


@router.post("", response_model=SubmitCircularOut, status_code=status.HTTP_202_ACCEPTED)
async def upload_circular(
    file: UploadFile = File(..., description="Circular PDF"),
    force: bool = Query(False, description="Re-process even if an identical file was uploaded before"),
    service: CircularService = Depends(get_circular_service_dep),
):
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty")
    if not data.startswith(PDF_SIGNATURE):
        raise HTTPException(status_code=415, detail="Only PDF files are supported")
    try:
        registration = await service.submit(data, file.filename or "circular.pdf", force)
    except CircularBusyError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error

    status_code = status.HTTP_200_OK if registration.duplicate else status.HTTP_202_ACCEPTED
    return _submit_response(registration.circular, registration.duplicate, status_code)


@router.get("", response_model=list[CircularOut])
async def list_circulars():
    return await circular_repository.list_all()


@router.get("/{circular_id}", response_model=CircularOut)
async def get_circular(circular: Circular = Depends(get_circular_or_404)):
    return circular


@router.get("/{circular_id}/clauses", response_model=list[ClauseOut])
async def list_clauses(circular: Circular = Depends(get_circular_or_404)):
    return await circular_repository.list_clauses(circular.id)


@router.get("/{circular_id}/obligations", response_model=list[ObligationOut])
async def list_obligations(
    circular: Circular = Depends(get_circular_or_404),
    applicable: bool | None = Query(None, description="Filter by applicability to the organisation"),
):
    return await obligation_repository.list_for_circular(circular.id, applicable)


@router.get("/{circular_id}/events", response_model=list[EventOut])
async def list_events(circular: Circular = Depends(get_circular_or_404)):
    return await event_repository.list_for_circular(circular.id)


@router.post("/{circular_id}/reprocess", response_model=SubmitCircularOut, status_code=status.HTTP_202_ACCEPTED)
async def reprocess_circular(
    circular: Circular = Depends(get_circular_or_404),
    service: CircularService = Depends(get_circular_service_dep),
):
    try:
        await service.reprocess(circular)
    except CircularBusyError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    return _submit_response(circular, False, status.HTTP_202_ACCEPTED)
