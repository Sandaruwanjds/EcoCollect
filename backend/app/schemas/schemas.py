"""Pydantic request and response schemas for API validation."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


class BinUpdateRequest(BaseModel):
    fill_level: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    odor_risk: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    capacity_litres: Optional[float] = Field(default=None, gt=0.0, le=10000.0)
    waste_type: Optional[Literal["GENERAL", "ORGANIC", "PAPER", "MIXED", "RECYCLABLE"]] = None
    sensor_status: Optional[Literal["ONLINE", "FAULTY"]] = None


class SettingsUpdateRequest(BaseModel):
    truck_capacity_litres: Optional[float] = Field(default=None, gt=0.0, le=50000.0)
    collection_threshold: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    odor_threshold: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    odor_min_fill: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    random_seed: Optional[int] = Field(default=None, ge=0, le=2_147_483_647)
    advance_hours: Optional[float] = Field(default=None, gt=0.0, le=168.0)


class SimulationRunRequest(BaseModel):
    cycles: int = Field(default=1, ge=1, le=20)
    advance_hours: float = Field(default=0.0, ge=0.0, le=168.0)
    scenario: Optional[str] = None
    truck_capacity_litres: Optional[float] = Field(default=None, gt=0.0, le=50000.0)
    collection_threshold: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    random_seed: Optional[int] = Field(default=None, ge=0, le=2_147_483_647)


class SimulationRandomizeRequest(BaseModel):
    seed: Optional[int] = Field(default=None, ge=0, le=2_147_483_647)


class SimulationAdvanceRequest(BaseModel):
    hours: Optional[float] = Field(default=None, gt=0.0, le=168.0)


class SimulationResetRequest(BaseModel):
    scenario: Optional[str] = None
    clear_history: bool = False
