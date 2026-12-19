"""Application configuration.

Configuration is read from environment variables (optionally via a local
``.env`` file that is never committed).  Only standard-library features are
used so the prototype has no dependency on paid or external services.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_DIR = BACKEND_DIR.parent


def _load_dotenv(path: Path) -> None:
    """Minimal .env loader (KEY=VALUE lines). Existing env vars win."""
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv(BACKEND_DIR / ".env")


def _csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    app_name: str = "EcoCollect"
    app_subtitle: str = "Intelligent Waste Management & Collection System"
    version: str = "1.0.0"
    database_url: str = field(
        default_factory=lambda: os.getenv(
            "ECOCOLLECT_DATABASE_URL", f"sqlite:///{(BACKEND_DIR / 'ecocollect.db').as_posix()}"
        )
    )
    cors_origins: list[str] = field(
        default_factory=lambda: _csv(
            os.getenv(
                "ECOCOLLECT_CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
            )
        )
    )
    dataset_path: Path = PROJECT_DIR / "data" / "waste_bins.csv"


settings = Settings()

# ---------------------------------------------------------------------------
# Deterministic domain defaults (documented in docs/AGENT_DESIGN.md)
# ---------------------------------------------------------------------------

#: Fixed simulated "epoch" – all simulated clocks start here so runs are reproducible.
SIMULATION_EPOCH = datetime(2026, 1, 5, 8, 0, 0)

DEFAULT_TRUCK_ID = "TRUCK-01"
DEFAULT_TRUCK_CAPACITY_L = 2500.0
DEPOT_X = 0.0
DEPOT_Y = 0.0

DEFAULT_SYSTEM_SETTINGS: dict[str, float | int] = {
    "truck_capacity_litres": DEFAULT_TRUCK_CAPACITY_L,
    "collection_threshold": 75.0,  # a bin is eligible when fill level is ABOVE this value
    "odor_threshold": 80.0,  # odor-based eligibility: odor risk >= this ...
    "odor_min_fill": 50.0,  # ... and fill level >= this
    "random_seed": 42,
    "advance_hours": 6.0,  # default simulated hours for "Advance Time"
}
