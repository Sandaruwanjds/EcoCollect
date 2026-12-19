"""Predefined, deterministic simulation scenarios (synthetic data)."""

from __future__ import annotations

from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import DEFAULT_TRUCK_CAPACITY_L, SIMULATION_EPOCH
from app.models import WasteBinORM
from app.seed import restore_bins
from app.simulation.environment import save_setting

BIN_IDS = [f"BIN-{i:03d}" for i in range(1, 11)]

SCENARIOS: dict[str, dict[str, Any]] = {
    "normal_mixed": {
        "title": "Normal mixed waste levels",
        "description": "The original synthetic dataset: a mix of normal, moderate, high and critical bins.",
        "fill": None,
        "odor": None,
        "capacity": DEFAULT_TRUCK_CAPACITY_L,
        "recommended": {"cycles": 1, "advance_hours": 0},
    },
    "all_below_threshold": {
        "title": "All bins below threshold",
        "description": "Every bin is at or below 60% with low odor – no collection should be scheduled.",
        "fill": [40, 35, 30, 45, 20, 50, 25, 60, 38, 55],
        "odor": [30, 45, 20, 35, 10, 25, 20, 40, 30, 30],
        "capacity": DEFAULT_TRUCK_CAPACITY_L,
        "recommended": {"cycles": 1, "advance_hours": 0},
    },
    "all_critical": {
        "title": "All bins critically full",
        "description": "Every bin is ≥ 95% full. Total waste exceeds one truck load, so some bins are deferred.",
        "fill": [97, 98, 96, 99, 95, 100, 96, 97, 98, 95],
        "odor": None,
        "capacity": DEFAULT_TRUCK_CAPACITY_L,
        "recommended": {"cycles": 1, "advance_hours": 0},
    },
    "limited_capacity": {
        "title": "Limited truck capacity",
        "description": "Original dataset with the truck capacity reduced to 800 L – capacity-based rejections occur.",
        "fill": None,
        "odor": None,
        "capacity": 800.0,
        "recommended": {"cycles": 1, "advance_hours": 0},
    },
    "high_odor": {
        "title": "High odor risk",
        "description": "Moderate fill levels with high odor risk – bins become eligible through the odor rule.",
        "fill": [60, 58, 65, 55, 40, 62, 52, 70, 48, 66],
        "odor": [85, 95, 82, 88, 90, 80, 92, 84, 95, 70],
        "capacity": DEFAULT_TRUCK_CAPACITY_L,
        "recommended": {"cycles": 1, "advance_hours": 0},
    },
    "dynamic_accumulation": {
        "title": "Dynamic waste accumulation",
        "description": "Bins start low; repeated cycles advance simulated time by 12 h so waste accumulates "
                       "and agents react as bins cross thresholds.",
        "fill": [40, 45, 30, 50, 15, 35, 20, 40, 45, 30],
        "odor": [20, 30, 10, 20, 5, 15, 10, 20, 25, 15],
        "capacity": DEFAULT_TRUCK_CAPACITY_L,
        "recommended": {"cycles": 4, "advance_hours": 12},
    },
}


def list_scenarios() -> list[dict[str, Any]]:
    return [
        {"key": k, "title": v["title"], "description": v["description"], "truck_capacity_litres": v["capacity"],
         "recommended": v["recommended"]}
        for k, v in SCENARIOS.items()
    ]


def apply_scenario(db: Session, key: str) -> dict[str, Any]:
    """Restore the dataset and apply scenario overrides (no commit)."""
    if key not in SCENARIOS:
        raise KeyError(key)
    spec = SCENARIOS[key]
    restore_bins(db)
    db.flush()
    rows = {r.id: r for r in db.scalars(select(WasteBinORM))}
    for i, bin_id in enumerate(BIN_IDS):
        if spec["fill"] is not None:
            rows[bin_id].fill_level = float(spec["fill"][i])
        if spec["odor"] is not None:
            rows[bin_id].odor_risk = float(spec["odor"][i])
    save_setting(db, "truck_capacity_litres", float(spec["capacity"]))
    save_setting(db, "simulated_time", SIMULATION_EPOCH.isoformat())
    return {"key": key, "title": spec["title"], "description": spec["description"],
            "truck_capacity_litres": spec["capacity"], "recommended": spec["recommended"]}
