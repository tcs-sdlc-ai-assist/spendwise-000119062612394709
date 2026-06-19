from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import Base, engine
from app.models import (  # noqa: F401 – register all models with Base
    Account,
    Alert,
    Budget,
    Category,
    DashboardCache,
    Goal,
    RecurringTransaction,
    Rule,
    Transaction,
    User,
)
from app.routers.auth import router as auth_router
from app.routers.transactions import router as transactions_router
from app.routers.imports import router as imports_router
from app.routers.categories import router as categories_router
from app.routers.rules import router as rules_router
from app.routers.accounts import router as accounts_router
from app.routers.budgets import router as budgets_router
from app.routers.alerts import router as alerts_router
from app.routers.dashboard import router as dashboard_router
from app.routers.reports import router as reports_router
from app.routers.goals import router as goals_router
from app.routers.recurring import router as recurring_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


app = FastAPI(
    title="SpendWise API",
    version="1.0.0",
    description="Personal finance and budgeting API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(transactions_router)
app.include_router(imports_router)
app.include_router(categories_router)
app.include_router(rules_router)
app.include_router(accounts_router)
app.include_router(budgets_router)
app.include_router(alerts_router)
app.include_router(dashboard_router)
app.include_router(reports_router)
app.include_router(goals_router)
app.include_router(recurring_router)


@app.get("/")
async def root() -> dict:
    return {"message": "SpendWise API", "docs": "/docs"}


@app.get("/api/v1/health")
async def health_check() -> dict:
    return {"status": "ok"}
