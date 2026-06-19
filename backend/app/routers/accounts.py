from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.account import (
    AccountBalanceResponse,
    AccountCreate,
    AccountResponse,
    AccountUpdate,
)
from app.services.account_service import AccountService

router = APIRouter(prefix="/api/v1/accounts", tags=["accounts"])


# --- Static routes MUST be defined before dynamic /{account_id} routes ---


@router.get("/currencies", response_model=list[str])
async def list_supported_currencies() -> list[str]:
    return AccountService.get_supported_currencies()


# --- Collection routes ---


@router.get("/", response_model=list[AccountResponse])
async def list_accounts(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[AccountResponse]:
    accounts = await AccountService.get_accounts(db, current_user.id)
    return [AccountResponse.model_validate(a) for a in accounts]


@router.post("/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
async def create_account(
    body: AccountCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> AccountResponse:
    account = await AccountService.create_account(db, current_user.id, body)
    return AccountResponse.model_validate(account)


# --- Item routes ---


@router.get("/{account_id}/balance", response_model=AccountBalanceResponse)
async def get_account_balance(
    account_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> AccountBalanceResponse:
    balance_data = await AccountService.get_balance(db, current_user.id, account_id)
    return AccountBalanceResponse(**balance_data)


@router.patch("/{account_id}", response_model=AccountResponse)
async def update_account(
    account_id: UUID,
    body: AccountUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> AccountResponse:
    account = await AccountService.update_account(
        db, current_user.id, account_id, body
    )
    return AccountResponse.model_validate(account)


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    account_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> None:
    await AccountService.delete_account(db, current_user.id, account_id)
