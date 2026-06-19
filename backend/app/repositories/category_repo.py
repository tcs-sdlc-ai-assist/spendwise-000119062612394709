import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryUpdate


class CategoryRepository:

    @staticmethod
    async def create(
        db: AsyncSession, data: CategoryCreate, user_id: uuid.UUID
    ) -> Category:
        category = Category(
            user_id=user_id,
            name=data.name,
            parent_id=data.parent_id,
            type=data.type,
        )
        db.add(category)
        await db.flush()
        await db.refresh(category)
        return category

    @staticmethod
    async def get_by_id(
        db: AsyncSession, cat_id: uuid.UUID, user_id: uuid.UUID
    ) -> Category | None:
        stmt = select(Category).where(
            Category.id == cat_id, Category.user_id == user_id
        )
        result = await db.execute(stmt)
        return result.scalars().first()

    @staticmethod
    async def list_by_user(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[Category]:
        stmt = (
            select(Category)
            .where(Category.user_id == user_id)
            .order_by(Category.name)
        )
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def update(
        db: AsyncSession,
        cat_id: uuid.UUID,
        user_id: uuid.UUID,
        data: CategoryUpdate,
    ) -> Category | None:
        stmt = select(Category).where(
            Category.id == cat_id, Category.user_id == user_id
        )
        result = await db.execute(stmt)
        category = result.scalars().first()
        if category is None:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(category, key, value)
        await db.flush()
        await db.refresh(category)
        return category

    @staticmethod
    async def delete(
        db: AsyncSession, cat_id: uuid.UUID, user_id: uuid.UUID
    ) -> bool:
        stmt = select(Category).where(
            Category.id == cat_id, Category.user_id == user_id
        )
        result = await db.execute(stmt)
        category = result.scalars().first()
        if category is None:
            return False
        await db.delete(category)
        await db.flush()
        return True
