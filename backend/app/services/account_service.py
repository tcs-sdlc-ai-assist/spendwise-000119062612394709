import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.account import Account
from app.models.transaction import Transaction
from app.repositories.account_repo import AccountRepository
from app.schemas.account import AccountCreate, AccountUpdate

SUPPORTED_CURRENCIES: list[str] = [
    "USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF", "CNY", "INR", "BRL",
]


class AccountService:

    @staticmethod
    async def create_account(
        db: AsyncSession, user_id: uuid.UUID, data: AccountCreate
    ) -> Account:
        existing = await AccountRepository.list_by_user(db, user_id)
        for acct in existing:
            if acct.name.lower() == data.name.lower():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="An account with this name already exists",
                )
        account = await AccountRepository.create(db, data, user_id)
        return account

    @staticmethod
    async def get_accounts(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[Account]:
        return await AccountRepository.list_by_user(db, user_id)

    @staticmethod
    async def update_account(
        db: AsyncSession,
        user_id: uuid.UUID,
        account_id: uuid.UUID,
        data: AccountUpdate,
    ) -> Account:
        account = await AccountRepository.update(db, account_id, user_id, data)
        if account is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Account not found",
            )
        return account

    @staticmethod
    async def delete_account(
        db: AsyncSession, user_id: uuid.UUID, account_id: uuid.UUID
    ) -> None:
        deleted = await AccountRepository.delete(db, account_id, user_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Account not found",
            )

    @staticmethod
    async def get_balance(
        db: AsyncSession, user_id: uuid.UUID, account_id: uuid.UUID
    ) -> dict:
        account = await AccountRepository.get_by_id(db, account_id, user_id)
        if account is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Account not found",
            )
        stmt = select(func.coalesce(func.sum(Transaction.amount_minor), 0)).where(
            Transaction.account_id == account_id,
            Transaction.user_id == user_id,
        )
        result = await db.execute(stmt)
        balance_minor: int = result.scalar() or 0
        return {"balance_minor": balance_minor, "currency": account.currency}

    @staticmethod
    def get_supported_currencies() -> list[str]:
        return list(SUPPORTED_CURRENCIES)
