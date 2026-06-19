import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.rule import Rule
from app.schemas.rule import RuleCreate, RuleUpdate


class RuleRepository:

    @staticmethod
    async def create(
        db: AsyncSession, data: RuleCreate, user_id: uuid.UUID
    ) -> Rule:
        rule = Rule(
            user_id=user_id,
            match_field=data.match_field,
            pattern=data.pattern,
            category_id=data.category_id,
            priority=data.priority,
        )
        db.add(rule)
        await db.flush()
        await db.refresh(rule)
        return rule

    @staticmethod
    async def get_by_id(
        db: AsyncSession, rule_id: uuid.UUID, user_id: uuid.UUID
    ) -> Rule | None:
        stmt = select(Rule).where(
            Rule.id == rule_id, Rule.user_id == user_id
        )
        result = await db.execute(stmt)
        return result.scalars().first()

    @staticmethod
    async def list_by_user_ordered(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[Rule]:
        stmt = (
            select(Rule)
            .where(Rule.user_id == user_id)
            .order_by(Rule.priority.asc())
        )
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def update(
        db: AsyncSession,
        rule_id: uuid.UUID,
        user_id: uuid.UUID,
        data: RuleUpdate,
    ) -> Rule | None:
        stmt = select(Rule).where(
            Rule.id == rule_id, Rule.user_id == user_id
        )
        result = await db.execute(stmt)
        rule = result.scalars().first()
        if rule is None:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(rule, key, value)
        await db.flush()
        await db.refresh(rule)
        return rule

    @staticmethod
    async def delete(
        db: AsyncSession, rule_id: uuid.UUID, user_id: uuid.UUID
    ) -> bool:
        stmt = select(Rule).where(
            Rule.id == rule_id, Rule.user_id == user_id
        )
        result = await db.execute(stmt)
        rule = result.scalars().first()
        if rule is None:
            return False
        await db.delete(rule)
        await db.flush()
        return True
