"""EcoCollect FastAPI application entry point."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import router as api_router
from app.config import settings
from app.database import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db(seed=True)
    yield


app = FastAPI(
    title=settings.app_name,
    description=(
        f"{settings.app_subtitle}. Three cooperating intelligent agents "
        "(Bin Monitoring, Priority Scheduling, Route Optimization & Truck) "
        "operating on a synthetic simulated dataset."
    ),
    version=settings.version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/", tags=["System"])
def root() -> dict[str, str]:
    return {
        "app": settings.app_name,
        "subtitle": settings.app_subtitle,
        "docs": "/docs",
        "health": "/api/health",
    }
