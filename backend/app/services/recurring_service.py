import uuid
from collections import defaultdict
from statistics import median

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.recurring_transaction import RecurringTransaction
from app.repositories.recurring_repo import RecurringRepository
from app.repositories.transaction_repo import TransactionRepository


def _classify_interval(median_days: float) -> str | None:
    """Return a human-readable interval type based on the median gap in days."""
    if abs(median_days - 7) <= 3:
        return "weekly"
    if abs(median_days - 14) <= 3:
        return "biweekly"
    if abs(median_days - 30) <= 5:
        return "monthly"
    if abs(median_days - 365) <= 15:
        return "yearly"
    return None


def _intervals_are_consistent(intervals: list[int]) -> bool:
    """Check whether all intervals are within ±3 days of the median."""
    if not intervals:
        return False
    med = median(intervals)
    return all(abs(iv - med) <= 3 for iv in intervals)


class RecurringDetectionService:

    @staticmethod
    async def detect_recurring(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[RecurringTransaction]:
        # Fetch all transactions for the user (use a large page to get them all)
        transactions, _total = await TransactionRepository.list_by_user(
            db, user_id, page=1, page_size=100_000
        )

        # Group by merchant (skip transactions without a merchant)
        merchant_groups: dict[str, list] = defaultdict(list)
        for txn in transactions:
            if txn.merchant:
                merchant_groups[txn.merchant].append(txn)

        detected: list[RecurringTransaction] = []

        for merchant, txns in merchant_groups.items():
            if len(txns) < 3:
                continue

            # Sort by date ascending
            txns.sort(key=lambda t: t.date)

            # Compute intervals between consecutive transactions (in days)
            intervals: list[int] = []
            for i in range(1, len(txns)):
                delta = (txns[i].date - txns[i - 1].date).days
                if delta > 0:
                    intervals.append(delta)

            if len(intervals) < 2:
                continue

            if not _intervals_are_consistent(intervals):
                continue

            med = median(intervals)
            interval_type = _classify_interval(med)
            if interval_type is None:
                continue

            # Use the most recent transaction as the representative
            latest_txn = txns[-1]

            # Skip if we already have a recurring record for this transaction
            existing = await RecurringRepository.get_by_transaction_id(
                db, latest_txn.id
            )
            if existing is not None:
                continue

            record = RecurringTransaction(
                transaction_id=latest_txn.id,
                user_id=user_id,
                merchant=merchant,
                amount_minor=latest_txn.amount_minor,
                currency=latest_txn.currency,
                interval=interval_type,
                status="detected",
                confirmed=False,
            )
            detected.append(record)

        if detected:
            detected = await RecurringRepository.bulk_create(db, detected)

        return detected

    @staticmethod
    async def list_recurring(
        db: AsyncSession, user_id: uuid.UUID
    ) -> list[RecurringTransaction]:
        return await RecurringRepository.list_by_user(db, user_id)

    @staticmethod
    async def confirm_recurring(
        db: AsyncSession, user_id: uuid.UUID, recurring_id: uuid.UUID
    ) -> RecurringTransaction:
        recurring = await RecurringRepository.update_status(
            db, recurring_id, user_id, status="confirmed", confirmed=True
        )
        if recurring is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Recurring transaction not found",
            )
        return recurring
