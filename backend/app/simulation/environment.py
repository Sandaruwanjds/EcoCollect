"""Simulated environment: the city, its waste bins, the truck and the clock.

Agents perceive and act on this in-memory environment.  The simulation
engine loads it from SQLite at the start of a run and writes the resulting
state back in a single transaction.
"""

from __future__ import annotations

import copy
import random
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import DEFAULT_SYSTEM_SETTINGS, DEFAULT_TRUCK_ID, SIMULATION_EPOCH
from app.knowledge.domain import (
    CollectionStatus,
    Location,
    LocationType,
    SensorStatus,
    Truck,
    WasteBin,
    WasteType,
)
from app.models import SystemSettingORM, TruckORM, WasteBinORM


@dataclass
class Environment:
    bins: dict[str, WasteBin]
    truck: Truck
    now: datetime
    settings: dict[str, Any] = field(default_factory=lambda: dict(DEFAULT_SYSTEM_SETTINGS))

    @property
    def depot(self) -> tuple[float, float]:
        return (self.truck.depot_x, self.truck.depot_y)

    def threshold(self, key: str) -> float:
        return float(self.settings.get(key, DEFAULT_SYSTEM_SETTINGS[key]))

    # ------------------------------------------------------------------
    @classmethod
    def from_db(cls, db: Session) -> "Environment":
        settings = load_settings(db)
        truck_row = db.get(TruckORM, DEFAULT_TRUCK_ID)
        if truck_row is None:
            raise RuntimeError("Truck record missing – database not initialised")
        bins = {row.id: bin_from_row(row) for row in db.scalars(select(WasteBinORM).order_by(WasteBinORM.id))}
        truck = Truck(
            truck_id=truck_row.id,
            capacity_litres=float(settings["truck_capacity_litres"]),
            depot_x=truck_row.depot_x,
            depot_y=truck_row.depot_y,
        )
        now = datetime.fromisoformat(str(settings.get("simulated_time", SIMULATION_EPOCH.isoformat())))
        return cls(bins=bins, truck=truck, now=now, settings=settings)

    def clone(self) -> "Environment":
        return copy.deepcopy(self)

    def snapshot(self) -> list[dict[str, Any]]:
        return [bin_to_dict(b, self.now) for b in sorted(self.bins.values(), key=lambda b: b.bin_id)]


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------

def bin_from_row(row: WasteBinORM) -> WasteBin:
    return WasteBin(
        bin_id=row.id,
        location=Location(row.location_name, LocationType(row.location_type), row.x, row.y),
        waste_type=WasteType(row.waste_type),
        capacity_litres=row.capacity_litres,
        fill_level=row.fill_level,
        odor_risk=row.odor_risk,
        last_collection_at=row.last_collection_at,
        sensor_status=SensorStatus(row.sensor_status),
        fill_rate_per_hour=row.fill_rate_per_hour,
        odor_rate_per_hour=row.odor_rate_per_hour,
        collection_status=CollectionStatus(row.collection_status),
        deferral_count=row.deferral_count,
    )


def bin_to_dict(b: WasteBin, now: datetime) -> dict[str, Any]:
    return {
        "bin_id": b.bin_id,
        "location_name": b.location.name,
        "location_type": b.location.location_type.value,
        "location_sensitivity": b.location.sensitivity,
        "x": b.location.x,
        "y": b.location.y,
        "waste_type": b.waste_type.value,
        "capacity_litres": b.capacity_litres,
        "fill_level": round(b.fill_level, 2),
        "odor_risk": round(b.odor_risk, 2),
        "hours_since_collection": round(b.hours_since_collection(now), 2),
        "last_collection_at": b.last_collection_at.isoformat(),
        "sensor_status": b.sensor_status.value,
        "collection_status": b.collection_status.value,
        "deferral_count": b.deferral_count,
        "estimated_volume": b.estimated_volume,
    }


def load_settings(db: Session) -> dict[str, Any]:
    values: dict[str, Any] = dict(DEFAULT_SYSTEM_SETTINGS)
    values["simulated_time"] = SIMULATION_EPOCH.isoformat()
    for row in db.scalars(select(SystemSettingORM)):
        values[row.key] = row.value
    return values


def save_setting(db: Session, key: str, value: Any) -> None:
    row = db.get(SystemSettingORM, key)
    if row is None:
        db.add(SystemSettingORM(key=key, value=value))
    else:
        row.value = value


def get_simulated_time(db: Session) -> datetime:
    row = db.get(SystemSettingORM, "simulated_time")
    return datetime.fromisoformat(str(row.value)) if row else SIMULATION_EPOCH


# ---------------------------------------------------------------------------
# environment dynamics (no commit – callers own the transaction)
# ---------------------------------------------------------------------------

def advance_time(db: Session, hours: float) -> datetime:
    """Simulate waste accumulation over ``hours`` using per-bin deterministic rates."""
    now = get_simulated_time(db) + timedelta(hours=hours)
    for row in db.scalars(select(WasteBinORM)):
        row.fill_level = round(min(100.0, row.fill_level + row.fill_rate_per_hour * hours), 2)
        row.odor_risk = round(min(100.0, row.odor_risk + row.odor_rate_per_hour * hours), 2)
        if row.collection_status in (CollectionStatus.COLLECTED.value, CollectionStatus.NOT_REQUIRED.value):
            row.collection_status = CollectionStatus.PENDING.value
    save_setting(db, "simulated_time", now.isoformat())
    return now


def randomize_levels(db: Session, seed: int) -> None:
    """Reproducibly randomise fill and odor levels (same seed → same values)."""
    rng = random.Random(seed)
    for row in db.scalars(select(WasteBinORM).order_by(WasteBinORM.id)):
        row.fill_level = round(rng.uniform(5, 100), 1)
        row.odor_risk = round(rng.uniform(0, 100), 1)
        if row.collection_status != CollectionStatus.DEFERRED.value:
            row.collection_status = CollectionStatus.PENDING.value
