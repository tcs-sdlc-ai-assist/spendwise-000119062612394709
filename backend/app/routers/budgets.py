from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.budget import BudgetCreate, BudgetResponse
from app.services.budget_service import BudgetService

router = APIRouter(prefix="/api/v1/budgets", tags=["budgets"])


@router.get("/", response_model=list[BudgetResponse])
async def list_budgets(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    month: str = Query(..., description="Month in YYYY-MM format"),
) -> list[BudgetResponse]:
    budgets = await BudgetService.list_budgets_with_progress(
        db, current_user.id, month
    )
    return [BudgetResponse.model_validate(b) for b in budgets]


@router.post("/", response_model=BudgetResponse, status_code=status.HTTP_201_CREATED)
async def create_budget(
    body: BudgetCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> BudgetResponse:
    budget = await BudgetService.create_budget(db, current_user.id, body)
    return BudgetResponse.model_validate(budget)
