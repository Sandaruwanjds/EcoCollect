"""Read models and environment operations used by the REST API."""

from __future__ import annotations

from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agents.bin_monitor_agent import classify_fill_level
from app.algorithms.priority_scoring import calculate_priority_score, classify_priority_level, is_collection_eligible
from app.config import DEFAULT_TRUCK_ID
from app.models import AgentMessageORM, SimulationRunORM, TruckORM, WasteBinORM
from app.simulation.environment import get_simulated_time, load_settings, save_setting


def set_truck_capacity(db: Session, capacity: float) -> None:
    save_setting(db, "truck_capacity_litres", float(capacity))
    truck = db.get(TruckORM, DEFAULT_TRUCK_ID)
    if truck is not None:
        truck.capacity_litres = float(capacity)


def bin_view(row: WasteBinORM, settings: dict[str, Any], now) -> dict[str, Any]:
    """Current sensor state plus a *live* evaluation using the same rules the agents use."""
    hours = max((now - row.last_collection_at).total_seconds() / 3600.0, 0.0)
    condition, rule = classify_fill_level(row.fill_level)
    eligible, reason = is_collection_eligible(
        row.fill_level,
        row.odor_risk,
        float(settings["collection_threshold"]),
        float(settings["odor_threshold"]),
        float(settings["odor_min_fill"]),
    )
    score, breakdown = calculate_priority_score(row.fill_level, row.location_sensitivity, row.odor_risk, hours)
    faulty = row.sensor_status != "ONLINE"
    return {
        "id": row.id,
        "location_name": row.location_name,
        "location_type": row.location_type,
        "location_sensitivity": row.location_sensitivity,
        "x": row.x,
        "y": row.y,
        "waste_type": row.waste_type,
        "capacity_litres": row.capacity_litres,
        "fill_level": row.fill_level,
        "odor_risk": row.odor_risk,
        "fill_rate_per_hour": row.fill_rate_per_hour,
        "odor_rate_per_hour": row.odor_rate_per_hour,
        "estimated_volume": round(row.capacity_litres * row.fill_level / 100.0, 2),
        "last_collection_at": row.last_collection_at.isoformat(),
        "hours_since_collection": round(hours, 2),
        "sensor_status": row.sensor_status,
        "collection_status": row.collection_status,
        "deferral_count": row.deferral_count,
        "condition": condition.value,
        "condition_rule": rule,
        "collection_required": eligible and not faulty,
        "eligibility_reason": "Sensor fault – reading cannot be trusted" if faulty else reason,
        "live_priority_score": score,
        "live_priority_level": classify_priority_level(row.fill_level, score, eligible and not faulty).value,
        "live_priority_breakdown": breakdown,
        "last_priority_score": row.priority_score,
        "last_priority_level": row.priority_level,
        "last_assessed_run_id": row.last_assessed_run_id,
        "updated_at": row.updated_at.isoformat() if row.updated_at else None,
    }


def list_bins(db: Session) -> list[dict[str, Any]]:
    settings = load_settings(db)
    now = get_simulated_time(db)
    return [bin_view(r, settings, now) for r in db.scalars(select(WasteBinORM).order_by(WasteBinORM.id))]


def get_bin(db: Session, bin_id: str) -> dict[str, Any] | None:
    row = db.get(WasteBinORM, bin_id)
    if row is None:
        return None
    return bin_view(row, load_settings(db), get_simulated_time(db))


def run_summary(run: SimulationRunORM) -> dict[str, Any]:
    return {
        "id": run.id,
        "status": run.status,
        "mode": run.mode,
        "cycle_index": run.cycle_index,
        "batch_id": run.batch_id,
        "current_stage": run.current_stage,
        "random_seed": run.random_seed,
        "simulated_time": run.simulated_time.isoformat(),
        "started_at": run.started_at.isoformat() + "Z",
        "completed_at": run.completed_at.isoformat() + "Z" if run.completed_at else None,
        "truck_capacity_litres": (run.settings or {}).get("truck_capacity_litres"),
        "collection_threshold": (run.settings or {}).get("collection_threshold"),
        "total_distance": run.total_distance,
        "collected_volume": run.collected_volume,
        "collected_bins": run.collected_bins,
        "deferred_bins": run.deferred_bins,
        "eligible_bins": run.eligible_bins,
        "truck_utilization": run.truck_utilization,
        "distance_saved_vs_baseline_a_pct": ((run.metrics or {}).get("comparison") or {}).get(
            "distance_saved_vs_baseline_a_pct"
        ),
        "urgent_coverage_pct": ((run.metrics or {}).get("proposed") or {}).get("urgent_coverage_pct"),
        "error": run.error,
    }


def run_detail(db: Session, run: SimulationRunORM) -> dict[str, Any]:
    message_count = db.scalar(
        select(func.count()).select_from(AgentMessageORM).where(AgentMessageORM.simulation_run_id == run.id)
    )
    return {
        **run_summary(run),
        "settings": run.settings,
        "initial_snapshot": run.initial_snapshot,
        "final_snapshot": run.final_snapshot,
        "schedule": run.schedule,
        "decisions": run.decisions,
        "agent_summaries": run.agent_summaries,
        "stage_log": run.stage_log,
        "route": run.route,
        "message_count": message_count or 0,
    }


def message_view(row: AgentMessageORM) -> dict[str, Any]:
    return {
        "message_id": row.message_id,
        "simulation_id": row.simulation_run_id,
        "sequence": row.sequence,
        "sender": row.sender,
        "receiver": row.receiver,
        "performative": row.performative,
        "conversation_id": row.conversation_id,
        "in_reply_to": row.in_reply_to,
        "timestamp": row.timestamp,
        "stage": row.stage,
        "content": row.content,
        "delivered": row.delivered,
        "delivered_at": row.delivered_at,
        "processed": row.processed,
        "processed_at": row.processed_at,
    }


def latest_completed_run(db: Session) -> SimulationRunORM | None:
    return db.scalar(
        select(SimulationRunORM)
        .where(SimulationRunORM.status == "COMPLETED")
        .order_by(SimulationRunORM.started_at.desc(), SimulationRunORM.id.desc())
        .limit(1)
    )
