"""Pytest fixtures: isolated in-memory SQLite database per test."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, configure_database, init_db
from app.main import app
from app.simulation import simulation_engine


@pytest.fixture()
def db_session():
    configure_database("sqlite:///:memory:")
    init_db(seed=True)
    simulation_engine.engine.active = None
    with SessionLocal() as session:
        yield session
    Base.metadata.drop_all(bind=SessionLocal.kw["bind"])


@pytest.fixture()
def client():
    configure_database("sqlite:///:memory:")
    init_db(seed=True)
    simulation_engine.engine.active = None
    with TestClient(app) as c:
        yield c
    simulation_engine.engine.active = None
