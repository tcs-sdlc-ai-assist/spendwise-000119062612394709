import uuid

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.category import Category
from app.repositories.category_repo import CategoryRepository
from app.schemas.category import CategoryCreate, CategoryUpdate


class CategoryService:

    @staticmethod
    async def create_category(
        db: AsyncSession, user_id: uuid.UUID, data: CategoryCreate
    ) -> Category:
        category = await CategoryRepository.create(db, data, user_id)
        return category

    @staticmethod
    async def get_categories(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[Category]:
        return await CategoryRepository.list_by_user(db, user_id)

    @staticmethod
    async def update_category(
        db: AsyncSession,
        user_id: uuid.UUID,
        category_id: uuid.UUID,
        data: CategoryUpdate,
    ) -> Category:
        category = await CategoryRepository.update(db, category_id, user_id, data)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
        return category

    @staticmethod
    async def delete_category(
        db: AsyncSession, user_id: uuid.UUID, category_id: uuid.UUID
    ) -> None:
        deleted = await CategoryRepository.delete(db, category_id, user_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Category not found",
            )
