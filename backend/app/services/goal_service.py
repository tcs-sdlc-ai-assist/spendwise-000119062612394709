import uuid

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.goal import Goal
from app.repositories.goal_repo import GoalRepository
from app.schemas.goal import GoalCreate, GoalUpdate


class GoalService:

    @staticmethod
    async def create_goal(
        db: AsyncSession, user_id: uuid.UUID, data: GoalCreate
    ) -> Goal:
        goal = await GoalRepository.create(db, data, user_id)
        return goal

    @staticmethod
    async def list_goals(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[Goal]:
        return await GoalRepository.list_by_user(db, user_id)

    @staticmethod
    async def update_goal(
        db: AsyncSession,
        user_id: uuid.UUID,
        goal_id: uuid.UUID,
        data: GoalUpdate,
    ) -> Goal:
        goal = await GoalRepository.update(db, goal_id, user_id, data)
        if goal is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Goal not found",
            )
        return goal

    @staticmethod
    async def delete_goal(
        db: AsyncSession, user_id: uuid.UUID, goal_id: uuid.UUID
    ) -> None:
        deleted = await GoalRepository.delete(db, goal_id, user_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Goal not found",
            )

    @staticmethod
    async def get_progress(
        db: AsyncSession, user_id: uuid.UUID, goal_id: uuid.UUID
    ) -> dict:
        goal = await GoalRepository.get_by_id(db, goal_id, user_id)
        if goal is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Goal not found",
            )
        progress_pct = (
            (goal.saved_minor / goal.target_minor) * 100
            if goal.target_minor > 0
            else 0.0
        )
        return {
            "goal_id": goal.id,
            "name": goal.name,
            "target_minor": goal.target_minor,
            "saved_minor": goal.saved_minor,
            "progress_pct": round(progress_pct, 2),
            "deadline": goal.deadline,
        }
