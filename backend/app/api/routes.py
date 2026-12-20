"""REST API router for EcoCollect.

Fixed routes (e.g., /api/simulation/history, /api/agents/messages) are always
registered before dynamic parameter routes (/api/simulation/{id}).
"""

from __future__ import annotations

import csv
import io
import json
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agents import ALL_AGENT_CLASSES
from app.config import DEFAULT_SYSTEM_SETTINGS, DEFAULT_TRUCK_CAPACITY_L, SIMULATION_EPOCH, settings
from app.database import get_db
from app.knowledge.domain import CollectionStatus, shared_vocabulary
from app.models import (
    AgentMessageORM,
    CollectionRecordORM,
    SimulationRunORM,
    TruckORM,
    WasteBinORM,
)
from app.schemas import (
    BinUpdateRequest,
    SettingsUpdateRequest,
    SimulationAdvanceRequest,
    SimulationRandomizeRequest,
    SimulationResetRequest,
    SimulationRunRequest,
)
from app.seed import DATASETS, list_datasets, restore_bins
from app.services.queries import (
    get_bin,
    latest_completed_run,
    list_bins,
    message_view,
    run_detail,
    run_summary,
    set_truck_capacity,
)
from app.services.scenarios import apply_scenario, list_scenarios
from app.simulation.environment import advance_time, get_simulated_time, load_settings, randomize_levels, save_setting
from app.simulation.simulation_engine import (
    SimulationBusyError,
    SimulationStateError,
    clear_history,
    engine as sim_engine,
)

router = APIRouter(prefix="/api")


def _handle_sim_error(exc: Exception) -> HTTPException:
    if isinstance(exc, SimulationBusyError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    if isinstance(exc, SimulationStateError):
        return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))
    if isinstance(exc, KeyError):
        return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unknown scenario: {exc}")
    if isinstance(exc, ValueError):
        return HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    return HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc))


# ---------------------------------------------------------------------------
# Health & Dashboard
# ---------------------------------------------------------------------------

@router.get("/health", tags=["System"])
def health(db: Session = Depends(get_db)) -> dict[str, Any]:
    bin_count = db.scalar(select(func.count()).select_from(WasteBinORM)) or 0
    run_count = db.scalar(select(func.count()).select_from(SimulationRunORM)) or 0
    return {
        "status": "ok",
        "app": settings.app_name,
        "subtitle": settings.app_subtitle,
        "version": settings.version,
        "database": "connected",
        "bins": bin_count,
        "simulation_runs": run_count,
        "simulation_busy": sim_engine.busy,
        "dataset_notice": "Synthetic / simulated academic dataset (not real-world sensor data).",
    }


@router.get("/dashboard", tags=["Dashboard"])
def dashboard(db: Session = Depends(get_db)) -> dict[str, Any]:
    bins = list_bins(db)
    sys_settings = load_settings(db)
    latest = latest_completed_run(db)

    condition_counts = {"NORMAL": 0, "MODERATE": 0, "HIGH": 0, "CRITICAL": 0}
    priority_counts = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "SKIPPED": 0}
    for b in bins:
        condition_counts[b["condition"]] = condition_counts.get(b["condition"], 0) + 1
        priority_counts[b["live_priority_level"]] = priority_counts.get(b["live_priority_level"], 0) + 1

    recent_messages: list[dict[str, Any]] = []
    if latest is not None:
        rows = db.scalars(
            select(AgentMessageORM)
            .where(AgentMessageORM.simulation_run_id == latest.id)
            .order_by(AgentMessageORM.sequence.desc())
            .limit(10)
        ).all()
        recent_messages = [message_view(r) for r in reversed(rows)]

    kpis = {
        "total_bins": len(bins),
        "critical_bins": condition_counts["CRITICAL"],
        "collection_required": sum(1 for b in bins if b["collection_required"]),
        "collected_bins": latest.collected_bins if latest else 0,
        "active_agents": len(ALL_AGENT_CLASSES),
        "truck_utilization": latest.truck_utilization if latest else 0.0,
        "collection_distance": latest.total_distance if latest else 0.0,
        "deferred_requests": latest.deferred_bins if latest else 0,
    }

    return {
        "kpis": kpis,
        "bins": bins,
        "condition_distribution": [
            {"name": k, "value": v} for k, v in condition_counts.items()
        ],
        "priority_distribution": [
            {"name": k, "value": v} for k, v in priority_counts.items()
        ],
        "latest_run": run_detail(db, latest) if latest else None,
        "latest_metrics": latest.metrics if latest else None,
        "recent_messages": recent_messages,
        "settings": sys_settings,
        "simulation_status": sim_engine.status(),
        "dataset_notice": "Synthetic simulated dataset for academic demonstration.",
    }


# ---------------------------------------------------------------------------
# Bins
# ---------------------------------------------------------------------------

@router.get("/bins", tags=["Bins"])
def api_list_bins(db: Session = Depends(get_db)) -> dict[str, Any]:
    bins = list_bins(db)
    return {
        "count": len(bins),
        "simulated_time": get_simulated_time(db).isoformat(),
        "dataset_notice": "Synthetic simulated dataset",
        "items": bins,
    }


@router.get("/bins/{bin_id}", tags=["Bins"])
def api_get_bin(bin_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    item = get_bin(db, bin_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Bin '{bin_id}' not found")
    return item


@router.patch("/bins/{bin_id}", tags=["Bins"])
def api_update_bin(bin_id: str, payload: BinUpdateRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    try:
        with sim_engine.mutation_guard():
            row = db.get(WasteBinORM, bin_id)
            if row is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Bin '{bin_id}' not found")
            updates = payload.model_dump(exclude_unset=True)
            for field, value in updates.items():
                setattr(row, field, value)
            if row.sensor_status == "FAULTY":
                row.collection_status = CollectionStatus.SENSOR_FAULT.value
            elif row.collection_status in (
                CollectionStatus.COLLECTED.value,
                CollectionStatus.NOT_REQUIRED.value,
                CollectionStatus.SENSOR_FAULT.value,
            ):
                row.collection_status = CollectionStatus.PENDING.value
            db.commit()
            return get_bin(db, bin_id)  # type: ignore[return-value]
    except HTTPException:
        raise
    except Exception as exc:
        db.rollback()
        raise _handle_sim_error(exc)


# ---------------------------------------------------------------------------
# Agents & Messages (fixed routes before any dynamic routes)
# ---------------------------------------------------------------------------

@router.get("/agents", tags=["Agents"])
def api_agents(db: Session = Depends(get_db)) -> dict[str, Any]:
    latest = latest_completed_run(db)
    active = sim_engine.active
    summaries: dict[str, Any] = {}
    if active is not None:
        summaries = {a.name: a.summary() for a in active.agents()}
    elif latest is not None and latest.agent_summaries:
        summaries = dict(latest.agent_summaries)

    agents = []
    for cls in ALL_AGENT_CLASSES:
        meta = cls.describe()
        live = summaries.get(cls.name) or {
            "name": cls.name,
            "state": "IDLE",
            "messages_sent": 0,
            "messages_received": 0,
            "duplicates_ignored": 0,
            "decision_count": 0,
            "latest_decision": None,
        }
        agents.append({**meta, **live})

    return {
        "agents": agents,
        "simulation_status": sim_engine.status(),
        "latest_run_id": latest.id if latest else None,
        "knowledge_model": shared_vocabulary(),
    }


@router.get("/agents/messages", tags=["Agents"])
def api_agent_messages(
    simulation_id: Optional[str] = Query(default=None),
    sender: Optional[str] = Query(default=None),
    receiver: Optional[str] = Query(default=None),
    performative: Optional[str] = Query(default=None),
    limit: int = Query(default=200, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    stmt = select(AgentMessageORM)
    if simulation_id:
        stmt = stmt.where(AgentMessageORM.simulation_run_id == simulation_id)
    if sender:
        stmt = stmt.where(AgentMessageORM.sender == sender)
    if receiver:
        stmt = stmt.where(AgentMessageORM.receiver == receiver)
    if performative:
        stmt = stmt.where(AgentMessageORM.performative == performative.upper())
    stmt = stmt.order_by(AgentMessageORM.created_at.desc(), AgentMessageORM.sequence.asc()).limit(limit)
    rows = db.scalars(stmt).all()
    if simulation_id:
        rows = sorted(rows, key=lambda r: r.sequence)
    else:
        rows = list(reversed(rows))
    return {"count": len(rows), "items": [message_view(r) for r in rows]}


# ---------------------------------------------------------------------------
# Settings
# ---------------------------------------------------------------------------

@router.get("/settings", tags=["Settings"])
def api_get_settings(db: Session = Depends(get_db)) -> dict[str, Any]:
    truck = db.get(TruckORM, "TRUCK-01")
    return {
        "settings": load_settings(db),
        "defaults": {**DEFAULT_SYSTEM_SETTINGS, "simulated_time": SIMULATION_EPOCH.isoformat()},
        "truck": {
            "id": truck.id,
            "name": truck.name,
            "capacity_litres": truck.capacity_litres,
            "depot_x": truck.depot_x,
            "depot_y": truck.depot_y,
            "status": truck.status,
            "last_load_litres": truck.last_load_litres,
        }
        if truck
        else None,
    }


@router.put("/settings", tags=["Settings"])
def api_update_settings(payload: SettingsUpdateRequest, db: Session = Depends(get_db)) -> dict[str, Any]:
    try:
        with sim_engine.mutation_guard():
            updates = payload.model_dump(exclude_unset=True)
            for key, value in updates.items():
                if key == "truck_capacity_litres":
                    set_truck_capacity(db, float(value))
                else:
                    save_setting(db, key, value)
            db.commit()
            return api_get_settings(db)
    except Exception as exc:
        db.rollback()
        raise _handle_sim_error(exc)


# ---------------------------------------------------------------------------
# Simulation (FIXED routes MUST come before /simulation/{run_id})
# ---------------------------------------------------------------------------

@router.get("/simulation/scenarios", tags=["Simulation"])
def api_list_scenarios() -> dict[str, Any]:
    return {"items": list_scenarios()}


@router.post("/simulation/run", tags=["Simulation"])
def api_run_simulation(
    payload: Optional[SimulationRunRequest] = None,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    req = payload or SimulationRunRequest()
    try:
        if req.scenario is not None:
            with sim_engine.mutation_guard():
                apply_scenario(db, req.scenario)
                db.commit()
        if (
            req.truck_capacity_litres is not None
            or req.collection_threshold is not None
            or req.random_seed is not None
        ):
            with sim_engine.mutation_guard():
                if req.truck_capacity_litres is not None:
                    set_truck_capacity(db, req.truck_capacity_litres)
                if req.collection_threshold is not None:
                    save_setting(db, "collection_threshold", req.collection_threshold)
                if req.random_seed is not None:
                    save_setting(db, "random_seed", req.random_seed)
                db.commit()

        run_ids = sim_engine.run(db, cycles=req.cycles, advance_hours=req.advance_hours)
        runs = [db.get(SimulationRunORM, rid) for rid in run_ids]
        latest = runs[-1]
        assert latest is not None
        return {
            "run_ids": run_ids,
            "cycles_completed": len(run_ids),
            "latest_run": run_detail(db, latest),
            "metrics": latest.metrics,
            "runs": [run_summary(r) for r in runs if r is not None],
        }
    except Exception as exc:
        db.rollback()
        raise _handle_sim_error(exc)


@router.post("/simulation/step", tags=["Simulation"])
def api_step_simulation(db: Session = Depends(get_db)) -> dict[str, Any]:
    try:
        result = sim_engine.step(db)
        run = db.get(SimulationRunORM, result["run_id"])
        result["run"] = run_detail(db, run) if run else None
        result["metrics"] = run.metrics if (run and result["completed"]) else None
        result["simulation_status"] = sim_engine.status()
        return result
    except Exception as exc:
        db.rollback()
        raise _handle_sim_error(exc)


@router.post("/simulation/randomize", tags=["Simulation"])
def api_randomize_simulation(
    payload: Optional[SimulationRandomizeRequest] = None,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    try:
        with sim_engine.mutation_guard():
            current_settings = load_settings(db)
            seed = payload.seed if (payload and payload.seed is not None) else int(current_settings["random_seed"])
            randomize_levels(db, seed)
            save_setting(db, "random_seed", seed)
            db.commit()
            return {"seed": seed, "bins": list_bins(db)}
    except Exception as exc:
        db.rollback()
        raise _handle_sim_error(exc)


@router.post("/simulation/advance", tags=["Simulation"])
def api_advance_simulation(
    payload: Optional[SimulationAdvanceRequest] = None,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    try:
        with sim_engine.mutation_guard():
            current_settings = load_settings(db)
            hours = payload.hours if (payload and payload.hours is not None) else float(current_settings["advance_hours"])
            new_time = advance_time(db, hours)
            db.commit()
            return {"hours_advanced": hours, "simulated_time": new_time.isoformat(), "bins": list_bins(db)}
    except Exception as exc:
        db.rollback()
        raise _handle_sim_error(exc)


class DatasetSwitchRequest(BaseModel):
    dataset: str
    run_after: bool = False


@router.get("/datasets", tags=["Simulation"])
def api_list_datasets(db: Session = Depends(get_db)) -> dict[str, Any]:
    current = load_settings(db)
    active = str(current.get("active_dataset") or "colombo_central")
    return {"active_dataset": active, "items": list_datasets()}


@router.post("/simulation/dataset", tags=["Simulation"])
def api_switch_dataset(
    payload: DatasetSwitchRequest,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if payload.dataset not in DATASETS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown dataset '{payload.dataset}'. Choose from: {', '.join(DATASETS)}",
        )
    try:
        with sim_engine.exclusive():
            sim_engine.abort_active(db)
            restore_bins(db, dataset_key=payload.dataset)
            save_setting(db, "active_dataset", payload.dataset)
            save_setting(db, "simulated_time", SIMULATION_EPOCH.isoformat())
            truck = db.get(TruckORM, "TRUCK-01")
            if truck is not None:
                truck.last_load_litres = 0.0
                truck.status = "AT_DEPOT"
            db.commit()

        latest_run = None
        if payload.run_after:
            run_ids = sim_engine.run(db, cycles=1, advance_hours=0.0)
            latest = db.get(SimulationRunORM, run_ids[-1])
            latest_run = run_detail(db, latest) if latest else None

        return {
            "active_dataset": payload.dataset,
            "dataset": DATASETS[payload.dataset],
            "bins": list_bins(db),
            "latest_run": latest_run,
        }
    except Exception as exc:
        db.rollback()
        raise _handle_sim_error(exc)


@router.post("/simulation/reset", tags=["Simulation"])
def api_reset_simulation(
    payload: Optional[SimulationResetRequest] = None,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    req = payload or SimulationResetRequest()
    try:
        with sim_engine.exclusive():
            aborted = sim_engine.abort_active(db)
            scenario_info = None
            if req.scenario:
                scenario_info = apply_scenario(db, req.scenario)
                set_truck_capacity(db, float(scenario_info["truck_capacity_litres"]))
            else:
                restore_bins(db)
                save_setting(db, "active_dataset", "colombo_central")
                for key, value in DEFAULT_SYSTEM_SETTINGS.items():
                    if key == "truck_capacity_litres":
                        set_truck_capacity(db, float(DEFAULT_TRUCK_CAPACITY_L))
                    else:
                        save_setting(db, key, value)
                save_setting(db, "simulated_time", SIMULATION_EPOCH.isoformat())
            truck = db.get(TruckORM, "TRUCK-01")
            if truck is not None:
                truck.last_load_litres = 0.0
                truck.status = "AT_DEPOT"
            if req.clear_history:
                clear_history(db)
            db.commit()
            return {
                "reset": True,
                "aborted_run_id": aborted,
                "scenario": scenario_info,
                "history_cleared": req.clear_history,
                "simulated_time": get_simulated_time(db).isoformat(),
                "settings": load_settings(db),
                "bins": list_bins(db),
            }
    except Exception as exc:
        db.rollback()
        raise _handle_sim_error(exc)


@router.get("/simulation/history", tags=["Simulation"])
def api_simulation_history(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    rows = db.scalars(
        select(SimulationRunORM)
        .order_by(SimulationRunORM.started_at.desc(), SimulationRunORM.id.desc())
        .limit(limit)
    ).all()
    return {"count": len(rows), "items": [run_summary(r) for r in rows]}


@router.get("/simulation/{run_id}", tags=["Simulation"])
def api_get_simulation(run_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    run = db.get(SimulationRunORM, run_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Simulation '{run_id}' not found")
    return {**run_detail(db, run), "metrics": run.metrics}


@router.get("/simulation/{run_id}/route", tags=["Simulation"])
def api_get_simulation_route(run_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    run = db.get(SimulationRunORM, run_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Simulation '{run_id}' not found")
    metrics = run.metrics or {}
    return {
        "simulation_id": run.id,
        "depot": {"x": 0.0, "y": 0.0},
        "route": run.route,
        "stops": [
            {
                "sequence": s.sequence,
                "stop_type": s.stop_type,
                "bin_id": s.bin_id,
                "x": s.x,
                "y": s.y,
                "leg_distance": s.leg_distance,
                "cumulative_distance": s.cumulative_distance,
                "cumulative_load": s.cumulative_load,
            }
            for s in run.route_stops
        ],
        "comparison_routes": metrics.get("routes", {}),
        "initial_snapshot": run.initial_snapshot,
        "final_snapshot": run.final_snapshot,
        "schedule": run.schedule,
        "total_distance": run.total_distance,
        "collected_volume": run.collected_volume,
        "truck_utilization": run.truck_utilization,
        "deferred_bins": run.deferred_bins,
        "distance_comparison": metrics.get("comparison", {}),
    }


@router.get("/simulation/{run_id}/metrics", tags=["Simulation"])
def api_get_simulation_metrics(run_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    run = db.get(SimulationRunORM, run_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Simulation '{run_id}' not found")
    return {"simulation_id": run.id, "status": run.status, "metrics": run.metrics or {}}


# ---------------------------------------------------------------------------
# Collections & Export
# ---------------------------------------------------------------------------

@router.get("/collections", tags=["Collections"])
def api_collections(
    simulation_id: Optional[str] = Query(default=None),
    bin_id: Optional[str] = Query(default=None),
    limit: int = Query(default=200, ge=1, le=1000),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    stmt = select(CollectionRecordORM)
    if simulation_id:
        stmt = stmt.where(CollectionRecordORM.simulation_run_id == simulation_id)
    if bin_id:
        stmt = stmt.where(CollectionRecordORM.bin_id == bin_id)
    stmt = stmt.order_by(CollectionRecordORM.created_at.desc(), CollectionRecordORM.stop_sequence.asc()).limit(limit)
    rows = db.scalars(stmt).all()
    bins_by_id = {b.id: b.location_name for b in db.scalars(select(WasteBinORM))}
    return {
        "count": len(rows),
        "items": [
            {
                "id": r.id,
                "simulation_id": r.simulation_run_id,
                "bin_id": r.bin_id,
                "location_name": bins_by_id.get(r.bin_id, ""),
                "truck_id": r.truck_id,
                "stop_sequence": r.stop_sequence,
                "collected_volume": r.collected_volume,
                "fill_level_before": r.fill_level_before,
                "odor_risk_before": r.odor_risk_before,
                "priority_score": r.priority_score,
                "priority_level": r.priority_level,
                "collected_at": r.collected_at.isoformat(),
            }
            for r in rows
        ],
    }


@router.get("/reports/export", tags=["Reports"])
def api_export_report(
    format: Literal["json", "csv"] = Query(default="json"),
    simulation_id: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> Response:
    run = db.get(SimulationRunORM, simulation_id) if simulation_id else latest_completed_run(db)
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No completed simulation run available to export.",
        )

    if format == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow([
            "simulation_id",
            "bin_id",
            "location_name",
            "rank",
            "fill_level",
            "estimated_volume_l",
            "priority_score",
            "priority_level",
            "status",
            "decision_reason",
        ])
        for item in run.schedule or []:
            prio = item.get("priority") or {}
            writer.writerow([
                run.id,
                item.get("bin_id"),
                item.get("location_name", ""),
                item.get("rank", ""),
                item.get("fill_level", ""),
                item.get("estimated_volume", ""),
                prio.get("score", ""),
                prio.get("level", ""),
                item.get("status", ""),
                item.get("decision_reason", ""),
            ])
        return Response(
            content=buf.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="ecocollect-{run.id}.csv"'},
        )

    messages = [
        message_view(m)
        for m in db.scalars(
            select(AgentMessageORM)
            .where(AgentMessageORM.simulation_run_id == run.id)
            .order_by(AgentMessageORM.sequence.asc())
        )
    ]
    payload = {
        "application": settings.app_name,
        "dataset_notice": "Synthetic / simulated data for academic demonstration.",
        "simulation": run_detail(db, run),
        "metrics": run.metrics,
        "messages": messages,
    }
    return Response(
        content=json.dumps(payload, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="ecocollect-{run.id}.json"'},
    )
