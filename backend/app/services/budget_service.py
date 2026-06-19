import uuid

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.budget import Budget
from app.repositories.budget_repo import BudgetRepository
from app.repositories.category_repo import CategoryRepository
from app.repositories.transaction_repo import TransactionRepository
from app.schemas.budget import BudgetCreate


class BudgetService:

    @staticmethod
    async def create_budget(
        db: AsyncSession,
        user_id: uuid.UUID,
        data: BudgetCreate,
    ) -> Budget:
        category = await CategoryRepository.get_by_id(db, data.category_id, user_id)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        budget = await BudgetRepository.upsert(
            db,
            user_id=user_id,
            category_id=data.category_id,
            month=data.month,
            limit_minor=data.limit_minor,
        )
        return budget

    @staticmethod
    async def list_budgets_with_progress(
        db: AsyncSession,
        user_id: uuid.UUID,
        month: str,
    ) -> list[dict]:
        budgets = await BudgetRepository.get_by_user_month(db, user_id, month)
        if not budgets:
            return []

        category_sums = await TransactionRepository.sum_by_category_month(
            db, user_id, month
        )
        sum_map: dict[uuid.UUID, int] = {
            cat_id: total for cat_id, total in category_sums
        }

        categories = await CategoryRepository.list_by_user(db, user_id)
        cat_name_map: dict[uuid.UUID, str] = {
            cat.id: cat.name for cat in categories
        }

        results: list[dict] = []
        for budget in budgets:
            spent_minor = sum_map.get(budget.category_id, 0)
            progress_pct = (
                round((spent_minor / budget.limit_minor) * 100, 2)
                if budget.limit_minor > 0
                else 0.0
            )
            results.append(
                {
                    "id": budget.id,
                    "user_id": budget.user_id,
                    "category_id": budget.category_id,
                    "category_name": cat_name_map.get(budget.category_id, "Unknown"),
                    "month": budget.month,
                    "limit_minor": budget.limit_minor,
                    "spent_minor": spent_minor,
                    "progress_pct": progress_pct,
                    "created_at": budget.created_at,
                    "updated_at": budget.updated_at,
                }
            )
        return results
