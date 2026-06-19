import hashlib
import uuid
from datetime import date

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.transaction import Transaction
from app.schemas.transaction import TransactionCreate


class TransactionRepository:

    @staticmethod
    async def create(
        db: AsyncSession, txn_data: TransactionCreate, user_id: uuid.UUID
    ) -> Transaction:
        hash_for_dedupe = hashlib.sha256(
            f"{user_id}:{txn_data.account_id}:{txn_data.date}:{txn_data.amount_minor}:{txn_data.merchant or ''}".encode()
        ).hexdigest()
        txn = Transaction(
            user_id=user_id,
            account_id=txn_data.account_id,
            date=txn_data.date,
            amount_minor=txn_data.amount_minor,
            currency=txn_data.currency,
            category_id=txn_data.category_id,
            merchant=txn_data.merchant,
            note=txn_data.note,
            hash_for_dedupe=hash_for_dedupe,
        )
        db.add(txn)
        await db.flush()
        await db.refresh(txn)
        return txn

    @staticmethod
    async def get_by_id(
        db: AsyncSession, txn_id: uuid.UUID, user_id: uuid.UUID
    ) -> Transaction | None:
        stmt = select(Transaction).where(
            Transaction.id == txn_id, Transaction.user_id == user_id
        )
        result = await db.execute(stmt)
        return result.scalars().first()

    @staticmethod
    async def list_by_user(
        db: AsyncSession,
        user_id: uuid.UUID,
        page: int,
        page_size: int,
        account_id: uuid.UUID | None = None,
        category_id: uuid.UUID | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> tuple[list[Transaction], int]:
        conditions = [Transaction.user_id == user_id]
        if account_id is not None:
            conditions.append(Transaction.account_id == account_id)
        if category_id is not None:
            conditions.append(Transaction.category_id == category_id)
        if start_date is not None:
            conditions.append(Transaction.date >= start_date)
        if end_date is not None:
            conditions.append(Transaction.date <= end_date)

        where_clause = and_(*conditions)

        count_stmt = select(func.count()).select_from(Transaction).where(where_clause)
        count_result = await db.execute(count_stmt)
        total = count_result.scalar() or 0

        offset = (page - 1) * page_size
        items_stmt = (
            select(Transaction)
            .where(where_clause)
            .order_by(Transaction.date.desc(), Transaction.created_at.desc())
            .offset(offset)
            .limit(page_size)
        )
        items_result = await db.execute(items_stmt)
        items = list(items_result.scalars().all())

        return items, total

    @staticmethod
    async def get_by_hash(
        db: AsyncSession, user_id: uuid.UUID, hash_for_dedupe: str
    ) -> Transaction | None:
        stmt = select(Transaction).where(
            Transaction.user_id == user_id,
            Transaction.hash_for_dedupe == hash_for_dedupe,
        )
        result = await db.execute(stmt)
        return result.scalars().first()

    @staticmethod
    async def sum_by_category_month(
        db: AsyncSession, user_id: uuid.UUID, month: str
    ) -> list[tuple[uuid.UUID, int]]:
        year_str, month_str = month.split("-")
        year = int(year_str)
        month_num = int(month_str)
        start = date(year, month_num, 1)
        if month_num == 12:
            end = date(year + 1, 1, 1)
        else:
            end = date(year, month_num + 1, 1)

        stmt = (
            select(
                Transaction.category_id,
                func.sum(Transaction.amount_minor).label("total"),
            )
            .where(
                Transaction.user_id == user_id,
                Transaction.category_id.isnot(None),
                Transaction.date >= start,
                Transaction.date < end,
            )
            .group_by(Transaction.category_id)
        )
        result = await db.execute(stmt)
        return [(row[0], row[1] or 0) for row in result.all()]

    @staticmethod
    async def bulk_create(
        db: AsyncSession, transactions: list[Transaction]
    ) -> list[Transaction]:
        db.add_all(transactions)
        await db.flush()
        for txn in transactions:
            await db.refresh(txn)
        return transactions
