"""Unit tests for agents, classification, priority scoring, routing and metrics."""

from __future__ import annotations

import math
import pytest

from app.agents.bin_monitor_agent import BinMonitorAgent, Percept, classify_fill_level
from app.agents.route_truck_agent import RouteTruckAgent
from app.agents.scheduler_agent import SchedulerAgent
from app.algorithms.priority_scoring import (
    calculate_priority_score,
    classify_priority_level,
    is_collection_eligible,
    waiting_time_score,
)
from app.algorithms.route_optimization import (
    RoutePoint,
    build_route,
    euclidean_distance,
    fixed_order_capacity_route,
    nearest_neighbor_route,
)
from app.communication.message import AgentMessage, Performative
from app.communication.message_bus import MessageBus
from app.knowledge.domain import BinCondition, PriorityLevel
from app.services.metrics import compute_metrics, distance_saved, safe_pct
from app.simulation.environment import Environment


# ---------------------------------------------------------------------------
# Classification boundaries & sensor validation
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "fill,expected",
    [
        (0.0, BinCondition.NORMAL),
        (49.9, BinCondition.NORMAL),
        (50.0, BinCondition.MODERATE),
        (75.0, BinCondition.MODERATE),
        (75.1, BinCondition.HIGH),
        (94.9, BinCondition.HIGH),
        (95.0, BinCondition.CRITICAL),
        (100.0, BinCondition.CRITICAL),
    ],
)
def test_classification_boundaries(fill: float, expected: BinCondition):
    cond, rule = classify_fill_level(fill)
    assert cond == expected
    assert expected.value in rule


def test_sensor_data_validation():
    good = Percept("BIN-001", "Hospital", "HOSPITAL", 2, 3, "GENERAL", 240, 80, 50, 24, "ONLINE", 0)
    assert BinMonitorAgent.validate_sensor_data(good) == (True, [])

    bad_fill = Percept("BIN-001", "Hospital", "HOSPITAL", 2, 3, "GENERAL", 240, 120, 50, 24, "ONLINE", 0)
    ok, issues = BinMonitorAgent.validate_sensor_data(bad_fill)
    assert not ok
    assert any("fill level" in i for i in issues)

    bad_neg = Percept("BIN-001", "Hospital", "HOSPITAL", 2, 3, "GENERAL", 240, -5, 50, 24, "ONLINE", 0)
    assert not BinMonitorAgent.validate_sensor_data(bad_neg)[0]

    faulty = Percept("BIN-001", "Hospital", "HOSPITAL", 2, 3, "GENERAL", 240, 80, 50, 24, "FAULTY", 0)
    ok, issues = BinMonitorAgent.validate_sensor_data(faulty)
    assert not ok
    assert any("FAULTY" in i for i in issues)


# ---------------------------------------------------------------------------
# Eligibility (threshold + odor rule) & Priority scoring
# ---------------------------------------------------------------------------

def test_odor_based_eligibility():
    assert is_collection_eligible(75.0, 20.0)[0] is False  # strictly > 75%
    assert is_collection_eligible(75.1, 20.0)[0] is True
    assert is_collection_eligible(50.0, 80.0)[0] is True  # odor rule met
    assert is_collection_eligible(49.9, 95.0)[0] is False  # fill < 50%
    assert is_collection_eligible(60.0, 79.9)[0] is False  # odor < 80%


def test_priority_score_formula_and_waiting_cap():
    assert waiting_time_score(0) == 0.0
    assert waiting_time_score(36) == pytest.approx(50.0)
    assert waiting_time_score(72) == pytest.approx(100.0)
    assert waiting_time_score(120) == pytest.approx(100.0)  # capped at 100

    # BIN-001: fill=95, hospital=100, odor=70, hours=36 (wait=50)
    score, breakdown = calculate_priority_score(95, 100, 70, 36)
    expected = round(0.55 * 95 + 0.20 * 100 + 0.15 * 70 + 0.10 * 50, 2)
    assert score == expected == 87.75
    assert breakdown["fill_level_contribution"] == 52.25
    assert breakdown["location_sensitivity_contribution"] == 20.0
    assert breakdown["odor_risk_contribution"] == 10.5
    assert breakdown["waiting_time_contribution"] == 5.0


def test_priority_classification_and_critical_first(db_session):
    assert classify_priority_level(95.0, 60.0, True) == PriorityLevel.CRITICAL
    assert classify_priority_level(80.0, 85.0, True) == PriorityLevel.CRITICAL
    assert classify_priority_level(80.0, 65.0, True) == PriorityLevel.HIGH
    assert classify_priority_level(55.0, 64.9, True) == PriorityLevel.MEDIUM
    assert classify_priority_level(95.0, 90.0, False) == PriorityLevel.SKIPPED

    env = Environment.from_db(db_session)
    bus = MessageBus("SIM-TEST-RANK")
    monitor = BinMonitorAgent(env)
    scheduler = SchedulerAgent()
    truck = RouteTruckAgent(env)
    for a in (monitor, scheduler, truck):
        a.attach(bus)

    monitor.run()
    bus.deliver_all()
    scheduler.process_messages()
    ranked = scheduler.create_collection_schedule()
    assert len(ranked) == 6  # BIN-001, 002, 004, 006, 008, 009
    assert ranked[0].priority.level == PriorityLevel.CRITICAL
    assert ranked[0].bin_id == "BIN-002"  # score 87.77 > BIN-001 87.75, both CRITICAL
    assert ranked[1].bin_id == "BIN-001"


# ---------------------------------------------------------------------------
# Route optimization: Euclidean, depot start/return, duplicate stop prevention
# ---------------------------------------------------------------------------

def test_route_distance_depot_and_duplicate_prevention():
    assert euclidean_distance((0, 0), (3, 4)) == pytest.approx(5.0)
    points = [RoutePoint("BIN-A", 3, 4, 100), RoutePoint("BIN-B", 6, 8, 100)]
    route = nearest_neighbor_route((0, 0), points)
    assert route.stops[0].stop_type == "DEPOT"
    assert route.stops[-1].stop_type == "DEPOT"
    assert route.bin_sequence == ["BIN-A", "BIN-B"]
    # Depot(0,0)->(3,4) = 5, (3,4)->(6,8) = 5, (6,8)->(0,0) = 10 => 20 km
    assert route.total_distance == pytest.approx(20.0)

    # Empty route stays at depot
    empty = nearest_neighbor_route((0, 0), [])
    assert empty.total_distance == 0.0
    assert len(empty.stops) == 1
    assert empty.stops[0].stop_type == "DEPOT"

    # Duplicate stops prevented
    with pytest.raises(ValueError, match="Duplicate stop"):
        build_route((0, 0), [RoutePoint("BIN-A", 1, 1, 50), RoutePoint("BIN-A", 1, 1, 50)], "test")


# ---------------------------------------------------------------------------
# Truck capacity constraints: accept, reject, never exceed capacity
# ---------------------------------------------------------------------------

def test_truck_capacity_accept_and_reject(db_session):
    env = Environment.from_db(db_session)
    env.truck.capacity_litres = 550.0  # fits BIN-002 (331.2 L) + BIN-001 (228 L) = 559.2 > 550!
    bus = MessageBus("SIM-CAP")
    monitor = BinMonitorAgent(env)
    scheduler = SchedulerAgent()
    truck = RouteTruckAgent(env)
    for a in (monitor, scheduler, truck):
        a.attach(bus)

    monitor.run()
    bus.deliver_all()
    scheduler.run()
    bus.deliver_all()
    truck.process_messages()
    bus.deliver_all()
    scheduler.run()
    bus.deliver_all()
    truck.run()
    bus.deliver_all()
    monitor.process_messages()
    scheduler.process_messages()

    assert truck.committed_load <= env.truck.capacity_litres
    assert env.truck.current_load <= env.truck.capacity_litres
    assert len(truck.accepted) >= 1
    assert len(truck.rejected) >= 1
    # Deferred bins have deferral_count incremented
    deferred = [r for r in scheduler.requests.values() if r.status.value == "DEFERRED"]
    assert len(deferred) == len(truck.rejected)
    assert all(r.deferral_count == 1 for r in deferred)
    # Collected bins reset to 0 fill and 0 odor
    for rec in truck.records:
        assert env.bins[rec.bin_id].fill_level == 0.0
        assert env.bins[rec.bin_id].odor_risk == 0.0


# ---------------------------------------------------------------------------
# Baseline comparisons & zero-denominator handling
# ---------------------------------------------------------------------------

def test_baseline_comparisons_and_zero_denominators():
    assert safe_pct(10, 0) is None
    assert distance_saved(0.0, 0.0) is None

    # Multi-trip Baseline A when capacity is tight
    pts = [RoutePoint("BIN-1", 1, 0, 400), RoutePoint("BIN-2", 2, 0, 400)]
    plan = fixed_order_capacity_route((0, 0), pts, capacity=500)
    assert len(plan.trips) == 2
    assert plan.route.total_distance == pytest.approx(6.0)  # 0->1->0 (2) + 0->2->0 (4)

    # Zero-eligible scenario handles zero urgent bins safely
    snap = [{"bin_id": "BIN-001", "x": 2.0, "y": 3.0, "capacity_litres": 240.0, "fill_level": 20.0}]
    metrics = compute_metrics(
        initial_snapshot=snap,
        schedule=[{"bin_id": "BIN-001", "eligible": False, "priority": {"level": "SKIPPED"}}],
        route={"algorithm": "Nearest Neighbor", "total_distance": 0.0, "stops": [], "bin_sequence": []},
        collected_bins=[],
        collected_volume=0.0,
        truck_capacity=2500.0,
    )
    assert metrics["proposed"]["urgent_coverage_pct"] is None
    assert metrics["proposed"]["distance_per_litre_km"] is None
    assert metrics["baseline_a"]["collection_stops"] == 1
    assert metrics["baseline_a"]["unnecessary_stops"] == 1
