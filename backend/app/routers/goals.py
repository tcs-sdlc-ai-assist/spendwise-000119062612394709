from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.goal import GoalCreate, GoalProgressResponse, GoalResponse, GoalUpdate
from app.services.goal_service import GoalService

router = APIRouter(prefix="/api/v1/goals", tags=["goals"])


@router.post("/", response_model=GoalResponse, status_code=status.HTTP_201_CREATED)
async def create_goal(
    body: GoalCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> GoalResponse:
    goal = await GoalService.create_goal(db, current_user.id, body)
    return GoalResponse.model_validate(goal)


@router.get("/", response_model=list[GoalResponse])
async def list_goals(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[GoalResponse]:
    goals = await GoalService.list_goals(db, current_user.id)
    return [GoalResponse.model_validate(g) for g in goals]


@router.patch("/{goal_id}", response_model=GoalResponse)
async def update_goal(
    goal_id: UUID,
    body: GoalUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> GoalResponse:
    goal = await GoalService.update_goal(db, current_user.id, goal_id, body)
    return GoalResponse.model_validate(goal)


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_goal(
    goal_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> None:
    await GoalService.delete_goal(db, current_user.id, goal_id)


@router.get("/{goal_id}/progress", response_model=GoalProgressResponse)
async def get_goal_progress(
    goal_id: UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> GoalProgressResponse:
    progress = await GoalService.get_progress(db, current_user.id, goal_id)
    return GoalProgressResponse.model_validate(progress)
