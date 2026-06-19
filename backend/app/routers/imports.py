from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.import_schemas import (
    ImportCommitRequest,
    ImportCommitResponse,
    ImportPreviewRequest,
    ImportPreviewResponse,
)
from app.services.import_service import ImportService

router = APIRouter(prefix="/api/v1/imports", tags=["imports"])


@router.post("/preview", response_model=ImportPreviewResponse)
async def preview_import(
    body: ImportPreviewRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ImportPreviewResponse:
    result = await ImportService.preview_import(
        db, current_user.id, body.csv_data, body.column_mapping
    )
    return ImportPreviewResponse.model_validate(result)


@router.post("/commit", response_model=ImportCommitResponse, status_code=status.HTTP_201_CREATED)
async def commit_import(
    body: ImportCommitRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ImportCommitResponse:
    transactions_dicts = [t.model_dump() for t in body.transactions]
    result = await ImportService.commit_import(db, current_user.id, transactions_dicts)
    return ImportCommitResponse.model_validate(result)
