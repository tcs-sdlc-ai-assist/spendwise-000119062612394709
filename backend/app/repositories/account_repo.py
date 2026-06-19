import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.account import Account
from app.schemas.account import AccountCreate, AccountUpdate


class AccountRepository:

    @staticmethod
    async def create(
        db: AsyncSession, account_data: AccountCreate, user_id: uuid.UUID
    ) -> Account:
        account = Account(
            user_id=user_id,
            name=account_data.name,
            type=account_data.type,
            currency=account_data.currency,
        )
        db.add(account)
        await db.flush()
        await db.refresh(account)
        return account

    @staticmethod
    async def get_by_id(
        db: AsyncSession, account_id: uuid.UUID, user_id: uuid.UUID
    ) -> Account | None:
        stmt = select(Account).where(
            Account.id == account_id, Account.user_id == user_id
        )
        result = await db.execute(stmt)
        return result.scalars().first()

    @staticmethod
    async def list_by_user(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[Account]:
        stmt = select(Account).where(Account.user_id == user_id).order_by(Account.created_at)
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def update(
        db: AsyncSession,
        account_id: uuid.UUID,
        user_id: uuid.UUID,
        update_data: AccountUpdate,
    ) -> Account | None:
        stmt = select(Account).where(
            Account.id == account_id, Account.user_id == user_id
        )
        result = await db.execute(stmt)
        account = result.scalars().first()
        if account is None:
            return None
        update_dict = update_data.model_dump(exclude_unset=True)
        for key, value in update_dict.items():
            setattr(account, key, value)
        account.updated_at = datetime.now(timezone.utc)
        await db.flush()
        await db.refresh(account)
        return account

    @staticmethod
    async def delete(
        db: AsyncSession, account_id: uuid.UUID, user_id: uuid.UUID
    ) -> bool:
        stmt = select(Account).where(
            Account.id == account_id, Account.user_id == user_id
        )
        result = await db.execute(stmt)
        account = result.scalars().first()
        if account is None:
            return False
        await db.delete(account)
        await db.flush()
        return True
