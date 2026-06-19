from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.report import ExportRequest, ExportResponse
from app.services.export_service import ExportService

router = APIRouter(prefix="/api/v1/reports", tags=["reports"])


@router.post("/export", response_model=ExportResponse)
async def export_report(
    body: ExportRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ExportResponse:
    result = await ExportService.export_report(
        db, current_user.id, body.month, body.format
    )
    return ExportResponse.model_validate(result)
