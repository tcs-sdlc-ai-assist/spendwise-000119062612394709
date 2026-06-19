import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.goal import Goal
from app.schemas.goal import GoalCreate, GoalUpdate


class GoalRepository:

    @staticmethod
    async def create(
        db: AsyncSession, data: GoalCreate, user_id: uuid.UUID
    ) -> Goal:
        goal = Goal(
            user_id=user_id,
            name=data.name,
            target_minor=data.target_minor,
            deadline=data.deadline,
        )
        db.add(goal)
        await db.flush()
        await db.refresh(goal)
        return goal

    @staticmethod
    async def get_by_id(
        db: AsyncSession, goal_id: uuid.UUID, user_id: uuid.UUID
    ) -> Goal | None:
        stmt = select(Goal).where(
            Goal.id == goal_id, Goal.user_id == user_id
        )
        result = await db.execute(stmt)
        return result.scalars().first()

    @staticmethod
    async def list_by_user(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[Goal]:
        stmt = (
            select(Goal)
            .where(Goal.user_id == user_id)
            .order_by(Goal.deadline)
        )
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def update(
        db: AsyncSession,
        goal_id: uuid.UUID,
        user_id: uuid.UUID,
        data: GoalUpdate,
    ) -> Goal | None:
        stmt = select(Goal).where(
            Goal.id == goal_id, Goal.user_id == user_id
        )
        result = await db.execute(stmt)
        goal = result.scalars().first()
        if goal is None:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(goal, key, value)
        goal.updated_at = datetime.now(timezone.utc)
        await db.flush()
        await db.refresh(goal)
        return goal

    @staticmethod
    async def delete(
        db: AsyncSession, goal_id: uuid.UUID, user_id: uuid.UUID
    ) -> bool:
        stmt = select(Goal).where(
            Goal.id == goal_id, Goal.user_id == user_id
        )
        result = await db.execute(stmt)
        goal = result.scalars().first()
        if goal is None:
            return False
        await db.delete(goal)
        await db.flush()
        return True
