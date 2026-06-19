import uuid

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.rule import Rule
from app.repositories.rule_repo import RuleRepository
from app.schemas.rule import RuleCreate, RuleUpdate


class RuleService:

    @staticmethod
    async def create_rule(
        db: AsyncSession, user_id: uuid.UUID, data: RuleCreate
    ) -> Rule:
        rule = await RuleRepository.create(db, data, user_id)
        return rule

    @staticmethod
    async def get_rules(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[Rule]:
        return await RuleRepository.list_by_user_ordered(db, user_id)

    @staticmethod
    async def update_rule(
        db: AsyncSession,
        user_id: uuid.UUID,
        rule_id: uuid.UUID,
        data: RuleUpdate,
    ) -> Rule:
        rule = await RuleRepository.update(db, rule_id, user_id, data)
        if rule is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Rule not found",
            )
        return rule

    @staticmethod
    async def delete_rule(
        db: AsyncSession, user_id: uuid.UUID, rule_id: uuid.UUID
    ) -> None:
        deleted = await RuleRepository.delete(db, rule_id, user_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Rule not found",
            )

    @staticmethod
    async def apply_rules(
        db: AsyncSession,
        user_id: uuid.UUID,
        merchant: str | None,
        note: str | None,
    ) -> uuid.UUID | None:
        rules = await RuleRepository.list_by_user_ordered(db, user_id)
        for rule in rules:
            pattern_lower = rule.pattern.lower()
            if rule.match_field == "merchant" and merchant is not None:
                if pattern_lower in merchant.lower():
                    return rule.category_id
            elif rule.match_field == "description" and note is not None:
                if pattern_lower in note.lower():
                    return rule.category_id
        return None
