"""SQLAlchemy ORM entities (SQLite tables)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class WasteBinORM(TimestampMixin, Base):
    __tablename__ = "waste_bins"
    __table_args__ = (
        CheckConstraint("fill_level >= 0 AND fill_level <= 100", name="ck_bin_fill_range"),
        CheckConstraint("odor_risk >= 0 AND odor_risk <= 100", name="ck_bin_odor_range"),
        CheckConstraint("capacity_litres > 0", name="ck_bin_capacity_positive"),
    )

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    location_name: Mapped[str] = mapped_column(String(80), nullable=False)
    location_type: Mapped[str] = mapped_column(String(30), nullable=False)
    location_sensitivity: Mapped[float] = mapped_column(Float, nullable=False)
    x: Mapped[float] = mapped_column(Float, nullable=False)
    y: Mapped[float] = mapped_column(Float, nullable=False)
    waste_type: Mapped[str] = mapped_column(String(20), nullable=False)
    capacity_litres: Mapped[float] = mapped_column(Float, nullable=False)
    fill_level: Mapped[float] = mapped_column(Float, nullable=False)
    odor_risk: Mapped[float] = mapped_column(Float, nullable=False)
    fill_rate_per_hour: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    odor_rate_per_hour: Mapped[float] = mapped_column(Float, nullable=False, default=0.5)
    last_collection_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    sensor_status: Mapped[str] = mapped_column(String(10), nullable=False, default="ONLINE")
    collection_status: Mapped[str] = mapped_column(String(20), nullable=False, default="PENDING")
    condition: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    priority_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    priority_level: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    deferral_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_assessed_run_id: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)

    collection_records: Mapped[list["CollectionRecordORM"]] = relationship(back_populates="bin")


class TruckORM(TimestampMixin, Base):
    __tablename__ = "trucks"
    __table_args__ = (CheckConstraint("capacity_litres > 0", name="ck_truck_capacity_positive"),)

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name: Mapped[str] = mapped_column(String(60), nullable=False)
    capacity_litres: Mapped[float] = mapped_column(Float, nullable=False)
    depot_x: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    depot_y: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="AT_DEPOT")
    last_load_litres: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)


class SimulationRunORM(TimestampMixin, Base):
    __tablename__ = "simulation_runs"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="RUNNING")
    mode: Mapped[str] = mapped_column(String(10), nullable=False, default="FULL")
    cycle_index: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    batch_id: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    current_stage: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    random_seed: Mapped[int] = mapped_column(Integer, nullable=False, default=42)
    truck_id: Mapped[str] = mapped_column(ForeignKey("trucks.id"), nullable=False)
    simulated_time: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    settings: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    initial_snapshot: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    final_snapshot: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    schedule: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    decisions: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    agent_summaries: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    stage_log: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    route: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    metrics: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    total_distance: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    collected_volume: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    collected_bins: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    deferred_bins: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    eligible_bins: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    truck_utilization: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    messages: Mapped[list["AgentMessageORM"]] = relationship(back_populates="run", cascade="all, delete-orphan")
    collection_records: Mapped[list["CollectionRecordORM"]] = relationship(
        back_populates="run", cascade="all, delete-orphan"
    )
    route_stops: Mapped[list["RouteStopORM"]] = relationship(
        back_populates="run", cascade="all, delete-orphan", order_by="RouteStopORM.sequence"
    )


class AgentMessageORM(Base):
    __tablename__ = "agent_messages"

    message_id: Mapped[str] = mapped_column(String(40), primary_key=True)
    simulation_run_id: Mapped[str] = mapped_column(
        ForeignKey("simulation_runs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sequence: Mapped[int] = mapped_column(Integer, nullable=False)
    sender: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    receiver: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    performative: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    conversation_id: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    in_reply_to: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    timestamp: Mapped[str] = mapped_column(String(40), nullable=False)
    stage: Mapped[str] = mapped_column(String(40), nullable=False, default="")
    content: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    delivered: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    delivered_at: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    processed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    processed_at: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

    run: Mapped[SimulationRunORM] = relationship(back_populates="messages")


class CollectionRecordORM(Base):
    __tablename__ = "collection_records"
    __table_args__ = (CheckConstraint("collected_volume >= 0", name="ck_record_volume"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    simulation_run_id: Mapped[str] = mapped_column(
        ForeignKey("simulation_runs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    bin_id: Mapped[str] = mapped_column(ForeignKey("waste_bins.id"), nullable=False, index=True)
    truck_id: Mapped[str] = mapped_column(ForeignKey("trucks.id"), nullable=False)
    stop_sequence: Mapped[int] = mapped_column(Integer, nullable=False)
    collected_volume: Mapped[float] = mapped_column(Float, nullable=False)
    fill_level_before: Mapped[float] = mapped_column(Float, nullable=False)
    odor_risk_before: Mapped[float] = mapped_column(Float, nullable=False)
    priority_score: Mapped[float] = mapped_column(Float, nullable=False)
    priority_level: Mapped[str] = mapped_column(String(10), nullable=False)
    collected_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, nullable=False)

    run: Mapped[SimulationRunORM] = relationship(back_populates="collection_records")
    bin: Mapped[WasteBinORM] = relationship(back_populates="collection_records")


class RouteStopORM(Base):
    __tablename__ = "route_stops"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    simulation_run_id: Mapped[str] = mapped_column(
        ForeignKey("simulation_runs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sequence: Mapped[int] = mapped_column(Integer, nullable=False)
    stop_type: Mapped[str] = mapped_column(String(10), nullable=False)
    bin_id: Mapped[Optional[str]] = mapped_column(ForeignKey("waste_bins.id"), nullable=True)
    x: Mapped[float] = mapped_column(Float, nullable=False)
    y: Mapped[float] = mapped_column(Float, nullable=False)
    leg_distance: Mapped[float] = mapped_column(Float, nullable=False)
    cumulative_distance: Mapped[float] = mapped_column(Float, nullable=False)
    cumulative_load: Mapped[float] = mapped_column(Float, nullable=False)

    run: Mapped[SimulationRunORM] = relationship(back_populates="route_stops")


class SystemSettingORM(Base):
    __tablename__ = "system_settings"

    key: Mapped[str] = mapped_column(String(50), primary_key=True)
    value: Mapped[Any] = mapped_column(JSON, nullable=False)
    description: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)
