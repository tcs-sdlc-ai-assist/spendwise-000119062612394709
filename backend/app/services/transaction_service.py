import hashlib
import uuid
from datetime import date

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.transaction import Transaction
from app.repositories.account_repo import AccountRepository
from app.repositories.transaction_repo import TransactionRepository
from app.schemas.transaction import TransactionCreate
from app.services.rule_service import RuleService


class TransactionService:

    @staticmethod
    def _compute_repo_hash(
        user_id: uuid.UUID,
        account_id: uuid.UUID,
        txn_date: date,
        amount_minor: int,
        merchant: str | None,
    ) -> str:
        """Compute the dedupe hash using the same format as TransactionRepository.create."""
        raw = f"{user_id}:{account_id}:{txn_date}:{amount_minor}:{merchant or ''}"
        return hashlib.sha256(raw.encode()).hexdigest()

    @staticmethod
    async def create_transaction(
        db: AsyncSession,
        user_id: uuid.UUID,
        data: TransactionCreate,
    ) -> Transaction:
        account = await AccountRepository.get_by_id(db, data.account_id, user_id)
        if account is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Account not found",
            )

        if data.category_id is None:
            auto_category = await RuleService.apply_rules(
                db, user_id, data.merchant, data.note
            )
            if auto_category is not None:
                data = data.model_copy(update={"category_id": auto_category})

        dedupe_hash = TransactionService._compute_repo_hash(
            user_id, data.account_id, data.date, data.amount_minor, data.merchant
        )

        existing = await TransactionRepository.get_by_hash(db, user_id, dedupe_hash)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Duplicate transaction",
            )

        txn = await TransactionRepository.create(db, data, user_id)
        return txn

    @staticmethod
    async def list_transactions(
        db: AsyncSession,
        user_id: uuid.UUID,
        page: int = 1,
        page_size: int = 20,
        account_id: uuid.UUID | None = None,
        category_id: uuid.UUID | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> tuple[list[Transaction], int]:
        return await TransactionRepository.list_by_user(
            db,
            user_id,
            page=page,
            page_size=page_size,
            account_id=account_id,
            category_id=category_id,
            start_date=start_date,
            end_date=end_date,
        )

    @staticmethod
    async def get_transaction(
        db: AsyncSession,
        user_id: uuid.UUID,
        transaction_id: uuid.UUID,
    ) -> Transaction:
        txn = await TransactionRepository.get_by_id(db, transaction_id, user_id)
        if txn is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found",
            )
        return txn
