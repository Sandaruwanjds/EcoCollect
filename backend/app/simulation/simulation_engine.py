"""Simulation engine / coordinator.

The coordinator owns the execution order and message delivery; each agent
performs its own perception, reasoning and actions.  A run consists of twelve
stages that can be executed all at once (``run``) or one at a time (``step``).
A non-blocking lock prevents overlapping simulation runs.
"""

from __future__ import annotations

import threading
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Callable

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.agents import BinMonitorAgent, RouteTruckAgent, SchedulerAgent
from app.agents.bin_monitor_agent import classify_fill_level
from app.communication.message_bus import MessageBus, MessageRecord
from app.knowledge.domain import CollectionStatus, RequestStatus
from app.models import (
    AgentMessageORM,
    CollectionRecordORM,
    RouteStopORM,
    SimulationRunORM,
    TruckORM,
    WasteBinORM,
    utcnow,
)
from app.simulation.environment import Environment, advance_time
from app.services.metrics import compute_metrics

STAGES: list[tuple[str, str]] = [
    ("initialize", "Initialize environment"),
    ("snapshot", "Capture initial environment snapshot"),
    ("monitor", "Monitor waste bins"),
    ("deliver_monitoring", "Deliver monitoring messages"),
    ("prioritize", "Calculate priorities"),
    ("propose", "Generate collection proposals"),
    ("negotiate", "Accept or reject proposals"),
    ("route", "Optimize the route"),
    ("collect", "Simulate waste collection"),
    ("persist", "Update database"),
    ("metrics", "Calculate performance metrics"),
    ("results", "Display final results"),
]


class SimulationBusyError(Exception):
    """Another simulation operation is currently executing."""


class SimulationStateError(Exception):
    """Operation not allowed in the current simulation state."""


def _iso_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def new_run_id() -> str:
    return f"SIM-{uuid.uuid4().hex[:12].upper()}"


@dataclass
class RunContext:
    run_id: str
    mode: str
    cycle_index: int = 1
    batch_id: str | None = None
    stage_index: int = 0
    env: Environment | None = None
    bus: MessageBus | None = None
    monitor: BinMonitorAgent | None = None
    scheduler: SchedulerAgent | None = None
    truck: RouteTruckAgent | None = None
    dirty_messages: set[str] = field(default_factory=set)
    flushed_sequence: int = 0
    stage_log: list[dict[str, Any]] = field(default_factory=list)
    initial_snapshot: list[dict[str, Any]] = field(default_factory=list)
    metrics: dict[str, Any] = field(default_factory=dict)

    @property
    def completed(self) -> bool:
        return self.stage_index >= len(STAGES)

    def agents(self) -> list[Any]:
        return [a for a in (self.monitor, self.scheduler, self.truck) if a is not None]


class SimulationEngine:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.active: RunContext | None = None

    # ------------------------------------------------------------------
    # concurrency control
    # ------------------------------------------------------------------
    @contextmanager
    def exclusive(self) -> Iterator[None]:
        if not self._lock.acquire(blocking=False):
            raise SimulationBusyError("A simulation operation is already running. Please wait.")
        try:
            yield
        finally:
            self._lock.release()

    @contextmanager
    def mutation_guard(self) -> Iterator[None]:
        """For environment edits: refuse while a run executes or a step-run is open."""
        with self.exclusive():
            if self.active is not None:
                raise SimulationStateError(
                    "A step-by-step simulation is in progress. Finish it (Step / Run) or reset first."
                )
            yield

    @property
    def busy(self) -> bool:
        return self._lock.locked()

    def status(self) -> dict[str, Any]:
        ctx = self.active
        return {
            "busy": self.busy,
            "stages": [{"index": i + 1, "key": k, "title": t} for i, (k, t) in enumerate(STAGES)],
            "active_run": None
            if ctx is None
            else {
                "run_id": ctx.run_id,
                "mode": ctx.mode,
                "completed_stages": ctx.stage_index,
                "next_stage": None if ctx.completed else {
                    "index": ctx.stage_index + 1, "key": STAGES[ctx.stage_index][0], "title": STAGES[ctx.stage_index][1]
                },
                "stage_log": ctx.stage_log,
                "agents": [a.summary() for a in ctx.agents()],
            },
        }

    # ------------------------------------------------------------------
    # public operations
    # ------------------------------------------------------------------
    def run(self, db: Session, cycles: int = 1, advance_hours: float = 0.0) -> list[str]:
        """Run complete simulation cycle(s). Finishes an open step-run first."""
        if cycles < 1:
            raise ValueError("cycles must be >= 1")
        with self.exclusive():
            run_ids: list[str] = []
            if self.active is not None:
                ctx = self.active
                while not ctx.completed:
                    self._execute_stage(db, ctx)
                self.active = None
                run_ids.append(ctx.run_id)
            batch_id = f"BATCH-{uuid.uuid4().hex[:8].upper()}" if cycles > 1 else None
            for i in range(cycles):
                if i > 0 and advance_hours > 0:
                    advance_time(db, advance_hours)
                    db.commit()
                ctx = RunContext(run_id=new_run_id(), mode="FULL", cycle_index=i + 1, batch_id=batch_id)
                while not ctx.completed:
                    self._execute_stage(db, ctx)
                run_ids.append(ctx.run_id)
            return run_ids

    def step(self, db: Session) -> dict[str, Any]:
        """Execute exactly one stage of a step-by-step run (starting one if needed)."""
        with self.exclusive():
            if self.active is None:
                self.active = RunContext(run_id=new_run_id(), mode="STEP")
            ctx = self.active
            try:
                result = self._execute_stage(db, ctx)
            except Exception:
                self.active = None
                raise
            if ctx.completed:
                self.active = None
            return result

    def abort_active(self, db: Session, reason: str = "Aborted by reset") -> str | None:
        """Abort an open step-run (caller must hold the lock)."""
        ctx = self.active
        self.active = None
        if ctx is None:
            return None
        run = db.get(SimulationRunORM, ctx.run_id)
        if run is not None:
            run.status = "ABORTED"
            run.error = reason
            run.completed_at = utcnow()
            db.commit()
        return ctx.run_id

    # ------------------------------------------------------------------
    # stage execution
    # ------------------------------------------------------------------
    def _execute_stage(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        key, title = STAGES[ctx.stage_index]
        handler: Callable[[Session, RunContext], dict[str, Any]] = getattr(self, f"_stage_{key}")
        started = _iso_now()
        if ctx.bus is not None:
            ctx.bus.stage = key
        try:
            summary = handler(db, ctx)
            new_messages = self._flush_messages(db, ctx)
            entry = {
                "index": ctx.stage_index + 1,
                "key": key,
                "title": title,
                "started_at": started,
                "completed_at": _iso_now(),
                "summary": summary,
                "messages": len(new_messages),
            }
            ctx.stage_log.append(entry)
            run = db.get(SimulationRunORM, ctx.run_id)
            if run is not None:
                run.current_stage = ctx.stage_index + 1
                run.stage_log = list(ctx.stage_log)
                if ctx.agents():
                    run.agent_summaries = {a.name: a.summary() for a in ctx.agents()}
            db.commit()
        except Exception as exc:
            db.rollback()
            run = db.get(SimulationRunORM, ctx.run_id)
            if run is not None:
                run.status = "FAILED"
                run.error = f"Stage '{key}' failed: {exc}"
                run.completed_at = utcnow()
                db.commit()
            raise
        ctx.stage_index += 1
        return {
            "run_id": ctx.run_id,
            "stage": entry,
            "completed": ctx.completed,
            "total_stages": len(STAGES),
            "new_messages": new_messages,
            "agents": [a.summary() for a in ctx.agents()],
        }

    # -- message persistence -------------------------------------------------
    def _listener(self, ctx: RunContext) -> Callable[[str, MessageRecord], None]:
        def on_event(_event: str, record: MessageRecord) -> None:
            ctx.dirty_messages.add(record.message.message_id)

        return on_event

    def _flush_messages(self, db: Session, ctx: RunContext) -> list[dict[str, Any]]:
        if ctx.bus is None or not ctx.dirty_messages:
            return []
        new: list[dict[str, Any]] = []
        for message_id in sorted(ctx.dirty_messages, key=lambda m: ctx.bus.get(m).sequence):  # type: ignore[union-attr]
            rec = ctx.bus.get(message_id)
            assert rec is not None
            row = db.get(AgentMessageORM, message_id)
            if row is None:
                m = rec.message
                row = AgentMessageORM(
                    message_id=m.message_id,
                    simulation_run_id=ctx.run_id,
                    sequence=rec.sequence,
                    sender=m.sender,
                    receiver=m.receiver,
                    performative=m.performative.value,
                    conversation_id=m.conversation_id,
                    in_reply_to=m.in_reply_to,
                    timestamp=m.timestamp,
                    stage=rec.stage,
                    content=m.content,
                )
                db.add(row)
            row.delivered = rec.delivered
            row.delivered_at = rec.delivered_at
            row.processed = rec.processed
            row.processed_at = rec.processed_at
            if rec.sequence > ctx.flushed_sequence:
                new.append({**rec.message.to_dict(), "sequence": rec.sequence, "stage": rec.stage})
        ctx.flushed_sequence = max([ctx.flushed_sequence, *[m["sequence"] for m in new]])
        ctx.dirty_messages.clear()
        return new

    # -- stages ---------------------------------------------------------------
    def _stage_initialize(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        env = Environment.from_db(db)
        ctx.env = env
        db.add(
            SimulationRunORM(
                id=ctx.run_id,
                status="RUNNING",
                mode=ctx.mode,
                cycle_index=ctx.cycle_index,
                batch_id=ctx.batch_id,
                random_seed=int(env.settings.get("random_seed", 42)),
                truck_id=env.truck.truck_id,
                simulated_time=env.now,
                settings={k: v for k, v in env.settings.items()},
            )
        )
        db.flush()
        bus = MessageBus(ctx.run_id, listener=self._listener(ctx))
        bus.stage = "initialize"
        ctx.bus = bus
        ctx.monitor = BinMonitorAgent(env)
        ctx.scheduler = SchedulerAgent()
        ctx.truck = RouteTruckAgent(env)
        for agent in ctx.agents():
            agent.attach(bus)
        return {
            "bins": len(env.bins),
            "truck_capacity_litres": env.truck.capacity_litres,
            "simulated_time": env.now.isoformat(),
            "agents_registered": bus.agent_names,
            "collection_threshold": env.threshold("collection_threshold"),
        }

    def _stage_snapshot(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.env is not None
        ctx.initial_snapshot = ctx.env.snapshot()
        for b in ctx.initial_snapshot:
            b["condition"] = classify_fill_level(b["fill_level"])[0].value
        run = db.get(SimulationRunORM, ctx.run_id)
        run.initial_snapshot = ctx.initial_snapshot
        fills = [b["fill_level"] for b in ctx.initial_snapshot]
        return {
            "bins": len(fills),
            "average_fill_level": round(sum(fills) / len(fills), 2) if fills else 0.0,
            "total_waste_volume_l": round(sum(b["estimated_volume"] for b in ctx.initial_snapshot), 2),
        }

    def _stage_monitor(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.monitor is not None
        sent = ctx.monitor.run()
        informs = [m for m in sent if m.performative.value == "INFORM"]
        return {
            "bins_observed": len(sent),
            "collection_required": sum(1 for m in informs if m.content.get("collection_required")),
            "sensor_faults": len(sent) - len(informs),
            "alerts": len(ctx.monitor.alerts),
            "messages_sent": len(sent),
        }

    def _stage_deliver_monitoring(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.bus is not None and ctx.scheduler is not None
        delivered = ctx.bus.deliver_all()
        processed = ctx.scheduler.process_messages()
        return {"delivered": delivered, "processed_by_scheduler": processed,
                "observations": len(ctx.scheduler.observations)}

    def _stage_prioritize(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.scheduler is not None
        ranked = ctx.scheduler.create_collection_schedule()
        levels = [r.priority.level.value for r in ctx.scheduler.requests.values()]
        return {
            "eligible": len(ranked),
            "critical": levels.count("CRITICAL"),
            "high": levels.count("HIGH"),
            "medium": levels.count("MEDIUM"),
            "skipped": levels.count("SKIPPED") + len(ctx.scheduler.sensor_faults),
            "ranking": [f"#{r.rank} {r.bin_id} ({r.priority.score:.2f}, {r.priority.level.value})" for r in ranked],
        }

    def _stage_propose(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.scheduler is not None and ctx.bus is not None
        proposals = ctx.scheduler.send_proposals()
        delivered = ctx.bus.deliver_all()
        return {"proposals_sent": len(proposals), "delivered": delivered}

    def _stage_negotiate(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.truck is not None and ctx.scheduler is not None and ctx.bus is not None
        ctx.truck.process_messages()  # evaluates PROPOSE messages → ACCEPT / REJECT
        ctx.bus.deliver_all()
        ctx.scheduler.process_messages()  # handle_response / reschedule_collection
        request = ctx.scheduler.request_execution()
        ctx.bus.deliver_all()
        return {
            "accepted": sorted(ctx.truck.accepted),
            "rejected": {k: v for k, v in sorted(ctx.truck.rejected.items())},
            "committed_load_l": ctx.truck.committed_load,
            "truck_capacity_l": ctx.truck.capacity,
            "execution_requested": request is not None,
        }

    def _stage_route(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.truck is not None
        ctx.truck.process_messages()  # REQUEST → optimize_route
        if ctx.truck.route is None:
            ctx.truck.optimize_route()
        route = ctx.truck.route
        return {
            "algorithm": route.algorithm,
            "sequence": ["Depot", *route.bin_sequence, "Depot"] if route.bin_sequence else ["Depot"],
            "total_distance_km": route.total_distance,
        }

    def _stage_collect(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.truck is not None and ctx.bus is not None and ctx.monitor and ctx.scheduler
        records = ctx.truck.simulate_collection()
        ctx.bus.deliver_all()
        ctx.monitor.process_messages()
        ctx.scheduler.process_messages()
        return {
            "bins_collected": len(records),
            "collected_volume_l": round(sum(r.collected_volume for r in records), 2),
            "truck_utilization_pct": round(sum(r.collected_volume for r in records) / ctx.truck.capacity * 100, 2)
            if ctx.truck.capacity else 0.0,
        }

    def _stage_persist(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        env, sched, truck = ctx.env, ctx.scheduler, ctx.truck
        assert env is not None and sched is not None and truck is not None and truck.route is not None
        rows = {r.id: r for r in db.query(WasteBinORM).all()}
        for bin_id, b in env.bins.items():
            row = rows[bin_id]
            req = sched.requests.get(bin_id)
            row.fill_level = b.fill_level
            row.odor_risk = b.odor_risk
            row.last_collection_at = b.last_collection_at
            row.last_assessed_run_id = ctx.run_id
            if bin_id in sched.sensor_faults:
                row.collection_status = CollectionStatus.SENSOR_FAULT.value
                row.condition = None
                row.priority_score = None
                row.priority_level = None
                continue
            if req is None:
                continue
            row.priority_score = req.priority.score
            row.priority_level = req.priority.level.value
            row.condition = classify_fill_level(req.fill_level)[0].value
            if req.status == RequestStatus.COLLECTED:
                row.collection_status = CollectionStatus.COLLECTED.value
                row.deferral_count = 0
            elif req.status in (RequestStatus.DEFERRED, RequestStatus.ACCEPTED):
                row.collection_status = CollectionStatus.DEFERRED.value
                row.deferral_count = req.deferral_count if req.status == RequestStatus.DEFERRED else row.deferral_count + 1
            else:
                row.collection_status = CollectionStatus.NOT_REQUIRED.value
                row.deferral_count = 0
        for rec in truck.records:
            db.add(CollectionRecordORM(simulation_run_id=ctx.run_id, **{k: v for k, v in rec.__dict__.items()}))
        for stop in truck.route.stops:
            db.add(RouteStopORM(simulation_run_id=ctx.run_id, **stop.to_dict()))
        truck_row = db.get(TruckORM, env.truck.truck_id)
        truck_row.last_load_litres = env.truck.current_load
        truck_row.status = "AT_DEPOT"

        run = db.get(SimulationRunORM, ctx.run_id)
        final = env.snapshot()
        for b in final:
            b["condition"] = classify_fill_level(b["fill_level"])[0].value
        run.final_snapshot = final
        run.schedule = sched.schedule_table()
        run.decisions = [d for a in ctx.agents() for d in a.decisions]
        run.route = truck.route.to_dict()
        collected_volume = round(sum(r.collected_volume for r in truck.records), 2)
        run.total_distance = truck.route.total_distance
        run.collected_volume = collected_volume
        run.collected_bins = len(truck.records)
        run.deferred_bins = sum(1 for r in sched.requests.values() if r.status == RequestStatus.DEFERRED)
        run.eligible_bins = sum(1 for r in sched.requests.values() if r.eligible)
        run.truck_utilization = round(collected_volume / truck.capacity * 100, 2) if truck.capacity else 0.0
        db.flush()
        return {
            "bins_updated": len(env.bins),
            "collection_records": len(truck.records),
            "route_stops": len(truck.route.stops),
            "transaction": "committed",
        }

    def _stage_metrics(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        assert ctx.env is not None and ctx.truck is not None and ctx.truck.route is not None
        run = db.get(SimulationRunORM, ctx.run_id)
        ctx.metrics = compute_metrics(
            ctx.initial_snapshot,
            list(run.schedule),
            ctx.truck.route.to_dict(),
            [r.bin_id for r in ctx.truck.records],
            run.collected_volume,
            ctx.truck.capacity,
            ctx.env.depot,
        )
        run.metrics = ctx.metrics
        c = ctx.metrics["comparison"]
        return {
            "proposed_distance_km": ctx.metrics["proposed"]["total_distance_km"],
            "baseline_a_distance_km": ctx.metrics["baseline_a"]["total_distance_km"],
            "baseline_b_distance_km": ctx.metrics["baseline_b"]["total_distance_km"],
            "distance_saved_vs_baseline_a_pct": c["distance_saved_vs_baseline_a_pct"],
            "distance_saved_vs_baseline_b_pct": c["distance_saved_vs_baseline_b_pct"],
            "urgent_coverage_pct": ctx.metrics["proposed"]["urgent_coverage_pct"],
        }

    def _stage_results(self, db: Session, ctx: RunContext) -> dict[str, Any]:
        run = db.get(SimulationRunORM, ctx.run_id)
        run.status = "COMPLETED"
        run.completed_at = utcnow()
        for agent in ctx.agents():
            agent.state = "DONE"
        return {
            "status": "COMPLETED",
            "collected_bins": run.collected_bins,
            "deferred_bins": run.deferred_bins,
            "total_distance_km": run.total_distance,
            "collected_volume_l": run.collected_volume,
            "truck_utilization_pct": run.truck_utilization,
            "messages_exchanged": len(ctx.bus.history()) if ctx.bus else 0,
        }


def clear_history(db: Session) -> None:
    """Delete all persisted simulation history (no commit)."""
    db.execute(delete(AgentMessageORM))
    db.execute(delete(RouteStopORM))
    db.execute(delete(CollectionRecordORM))
    db.execute(delete(SimulationRunORM))


engine = SimulationEngine()
