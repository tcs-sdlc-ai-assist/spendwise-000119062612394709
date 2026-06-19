from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.recurring import RecurringTransactionResponse
from app.services.recurring_service import RecurringDetectionService

router = APIRouter(prefix="/api/v1/recurring", tags=["recurring"])


@router.get("/", response_model=list[RecurringTransactionResponse])
async def list_recurring(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[RecurringTransactionResponse]:
    records = await RecurringDetectionService.list_recurring(db, current_user.id)
    return [RecurringTransactionResponse.model_validate(r) for r in records]


@router.post("/{recurring_id}/confirm", response_model=RecurringTransactionResponse)
async def confirm_recurring(
    recurring_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> RecurringTransactionResponse:
    record = await RecurringDetectionService.confirm_recurring(
        db, current_user.id, recurring_id
    )
    return RecurringTransactionResponse.model_validate(record)
