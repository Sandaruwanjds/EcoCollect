"""Database seeding with the synthetic EcoCollect dataset.

All values are SYNTHETIC and SIMULATED for an academic demonstration.
"""

from __future__ import annotations

import csv
from datetime import timedelta
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import (
    DEFAULT_SYSTEM_SETTINGS,
    DEFAULT_TRUCK_CAPACITY_L,
    DEFAULT_TRUCK_ID,
    DEPOT_X,
    DEPOT_Y,
    SIMULATION_EPOCH,
    settings,
)
from app.knowledge.domain import LOCATION_SENSITIVITY, LocationType, SensorStatus, WasteType
from app.models import SystemSettingORM, TruckORM, WasteBinORM

SETTING_DESCRIPTIONS = {
    "truck_capacity_litres": "Truck capacity in litres",
    "collection_threshold": "A bin is eligible when its fill level is above this percentage",
    "odor_threshold": "Odor-based eligibility: odor risk at or above this value",
    "odor_min_fill": "Odor-based eligibility: minimum fill level",
    "random_seed": "Seed for reproducible randomisation",
    "advance_hours": "Default simulated hours for Advance Time",
    "simulated_time": "Current simulated clock (ISO-8601)",
}


DATASETS: dict[str, dict[str, Any]] = {
    "colombo_central": {
        "key": "colombo_central",
        "title": "Colombo Central Zone",
        "subtitle": "Hospital, Pettah Market, Town Hall, Maradana & Galle Face",
        "file": "waste_bins.csv",
        "zone": "Central Metro",
    },
    "colombo_north": {
        "key": "colombo_north",
        "title": "Colombo North & Port Zone",
        "subtitle": "Peliyagoda Fish Market, Modara, Kotahena, Dematagoda & Port Gate",
        "file": "waste_bins_north.csv",
        "zone": "North & Port",
    },
    "colombo_south": {
        "key": "colombo_south",
        "title": "Colombo South & Coastal Zone",
        "subtitle": "Colombo Central Hospital, Wellawatte, Dehiwala, Nugegoda & Ratmalana",
        "file": "waste_bins_south.csv",
        "zone": "South Coastal",
    },
}


def list_datasets() -> list[dict[str, Any]]:
    return [
        {
            "key": d["key"],
            "title": d["title"],
            "subtitle": d["subtitle"],
            "zone": d["zone"],
            "file": d["file"],
        }
        for d in DATASETS.values()
    ]


def resolve_dataset_path(dataset_key: str | None = None) -> Path:
    if not dataset_key or dataset_key == "colombo_central":
        return settings.dataset_path
    meta = DATASETS.get(dataset_key)
    if meta is None:
        raise ValueError(f"Unknown dataset '{dataset_key}'. Choose from: {', '.join(DATASETS)}")
    return settings.dataset_path.parent / str(meta["file"])


def load_dataset(path: Path | None = None, dataset_key: str | None = None) -> list[dict[str, Any]]:
    """Read and validate the synthetic CSV dataset."""
    path = path or resolve_dataset_path(dataset_key)
    rows: list[dict[str, Any]] = []
    with open(path, newline="", encoding="utf-8") as fh:
        for raw in csv.DictReader(fh):
            row = {
                "id": raw["bin_id"].strip(),
                "location_name": raw["location_name"].strip(),
                "location_type": LocationType(raw["location_type"].strip()).value,
                "x": float(raw["x"]),
                "y": float(raw["y"]),
                "fill_level": float(raw["fill_level"]),
                "capacity_litres": float(raw["capacity_litres"]),
                "odor_risk": float(raw["odor_risk"]),
                "waste_type": WasteType(raw["waste_type"].strip()).value,
                "hours_since_collection": float(raw["hours_since_collection"]),
                "fill_rate_per_hour": float(raw["fill_rate_per_hour"]),
                "odor_rate_per_hour": float(raw["odor_rate_per_hour"]),
                "sensor_status": SensorStatus(raw["sensor_status"].strip()).value,
            }
            if not (0 <= row["fill_level"] <= 100 and 0 <= row["odor_risk"] <= 100):
                raise ValueError(f"Invalid sensor values in dataset row {row['id']}")
            rows.append(row)
    if len(rows) != 10:
        raise ValueError(f"Expected 10 bins in dataset, found {len(rows)}")
    return rows


def _bin_kwargs(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "location_name": row["location_name"],
        "location_type": row["location_type"],
        "location_sensitivity": LOCATION_SENSITIVITY[LocationType(row["location_type"])],
        "x": row["x"],
        "y": row["y"],
        "waste_type": row["waste_type"],
        "capacity_litres": row["capacity_litres"],
        "fill_level": row["fill_level"],
        "odor_risk": row["odor_risk"],
        "fill_rate_per_hour": row["fill_rate_per_hour"],
        "odor_rate_per_hour": row["odor_rate_per_hour"],
        "last_collection_at": SIMULATION_EPOCH - timedelta(hours=row["hours_since_collection"]),
        "sensor_status": row["sensor_status"],
        "collection_status": "PENDING",
        "condition": None,
        "priority_score": None,
        "priority_level": None,
        "deferral_count": 0,
        "last_assessed_run_id": None,
    }


def restore_bins(db: Session, dataset_key: str | None = None) -> None:
    """Restore all bins to the selected synthetic dataset defaults (no commit)."""
    existing = {b.id: b for b in db.scalars(select(WasteBinORM))}
    for row in load_dataset(dataset_key=dataset_key):
        kwargs = _bin_kwargs(row)
        if row["id"] in existing:
            for key, value in kwargs.items():
                setattr(existing[row["id"]], key, value)
        else:
            db.add(WasteBinORM(id=row["id"], **kwargs))


def seed_database(db: Session) -> None:
    """Idempotently create the dataset, truck and settings."""
    if db.scalar(select(WasteBinORM.id).limit(1)) is None:
        restore_bins(db)
    if db.get(TruckORM, DEFAULT_TRUCK_ID) is None:
        db.add(
            TruckORM(
                id=DEFAULT_TRUCK_ID,
                name="Collection Truck 01",
                capacity_litres=DEFAULT_TRUCK_CAPACITY_L,
                depot_x=DEPOT_X,
                depot_y=DEPOT_Y,
            )
        )
    defaults: dict[str, Any] = dict(DEFAULT_SYSTEM_SETTINGS)
    defaults["simulated_time"] = SIMULATION_EPOCH.isoformat()
    for key, value in defaults.items():
        if db.get(SystemSettingORM, key) is None:
            db.add(SystemSettingORM(key=key, value=value, description=SETTING_DESCRIPTIONS.get(key, "")))
    db.commit()
