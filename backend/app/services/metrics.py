"""Performance evaluation: proposed intelligent method vs. conventional baselines.

All methods start from the *same* initial environment snapshot and use the
same Euclidean distance function.  No improvement is assumed – every number
is calculated from the actual simulated routes.
"""

from __future__ import annotations

from typing import Any

from app.algorithms.route_optimization import (
    RoutePoint,
    fixed_order_capacity_route,
    fixed_order_route,
)

URGENT_LEVELS = {"CRITICAL", "HIGH"}


def safe_pct(numerator: float, denominator: float) -> float | None:
    """Percentage with zero-denominator protection (returns None when undefined)."""
    if not denominator:
        return None
    return round(numerator / denominator * 100.0, 2)


def safe_ratio(numerator: float, denominator: float, digits: int = 5) -> float | None:
    if not denominator:
        return None
    return round(numerator / denominator, digits)


def distance_saved(baseline: float, proposed: float) -> float | None:
    """Distance Saved (%) = (Baseline − Proposed) / Baseline × 100."""
    if not baseline:
        return None
    return round((baseline - proposed) / baseline * 100.0, 2)


def _method_metrics(
    name: str,
    description: str,
    distance: float,
    collected: list[str],
    volume: float,
    eligible: set[str],
    urgent: set[str],
    available_capacity: float,
    trips: int,
) -> dict[str, Any]:
    collected_set = set(collected)
    urgent_collected = urgent & collected_set
    return {
        "name": name,
        "description": description,
        "total_distance_km": round(distance, 3),
        "collection_stops": len(collected),
        "trips": trips,
        "waste_volume_collected_l": round(volume, 2),
        "urgent_bins_total": len(urgent),
        "urgent_bins_collected": len(urgent_collected),
        "urgent_coverage_pct": safe_pct(len(urgent_collected), len(urgent)),
        "eligible_bins_total": len(eligible),
        "eligible_bins_collected": len(eligible & collected_set),
        "collection_coverage_pct": safe_pct(len(eligible & collected_set), len(eligible)),
        "unnecessary_stops": len(collected_set - eligible),
        "deferred_urgent_bins": sorted(urgent - collected_set),
        "available_capacity_l": round(available_capacity, 2),
        "truck_utilization_pct": safe_pct(volume, available_capacity),
        "distance_per_litre_km": safe_ratio(distance, volume),
        "collected_bins": collected,
    }


def compute_metrics(
    initial_snapshot: list[dict[str, Any]],
    schedule: list[dict[str, Any]],
    route: dict[str, Any],
    collected_bins: list[str],
    collected_volume: float,
    truck_capacity: float,
    depot: tuple[float, float] = (0.0, 0.0),
) -> dict[str, Any]:
    eligible = {r["bin_id"] for r in schedule if r.get("eligible")}
    urgent = {
        r["bin_id"]
        for r in schedule
        if r.get("eligible") and r.get("priority") and r["priority"].get("level") in URGENT_LEVELS
    }
    snap = {b["bin_id"]: b for b in initial_snapshot}

    # Proposed: intelligent priority selection + Nearest Neighbor (single trip)
    proposed = _method_metrics(
        "Proposed (priority + Nearest Neighbor)",
        "Agents select eligible bins by priority within truck capacity; route ordered by Nearest Neighbor.",
        float(route.get("total_distance", 0.0)),
        collected_bins,
        collected_volume,
        eligible,
        urgent,
        truck_capacity,
        1 if collected_bins else 0,
    )

    # Baseline A: conventional fixed schedule – all bins, predefined (ID) order, depot returns
    all_points = [
        RoutePoint(b["bin_id"], b["x"], b["y"], round(b["capacity_litres"] * b["fill_level"] / 100.0, 2))
        for b in sorted(initial_snapshot, key=lambda b: b["bin_id"])
    ]
    plan_a = fixed_order_capacity_route(depot, all_points, truck_capacity)
    a_collected = [s.bin_id for s in plan_a.route.stops if s.bin_id]
    a_volume = sum(p.volume for p in all_points if p.bin_id in set(a_collected))
    baseline_a = _method_metrics(
        "Baseline A (conventional fixed schedule)",
        "Visits every bin in predefined ID order regardless of fill level; returns to the depot "
        "to unload whenever the next bin would exceed capacity.",
        plan_a.route.total_distance,
        a_collected,
        a_volume,
        eligible,
        urgent,
        truck_capacity * max(len(plan_a.trips), 1),
        len(plan_a.trips),
    )
    baseline_a["trip_details"] = [
        {**t, "utilization_pct": safe_pct(t["volume"], truck_capacity)} for t in plan_a.trips
    ]
    baseline_a["uncollectable_bins"] = plan_a.skipped

    # Baseline B: same selected bins as the proposed method, fixed (ID) order
    selected_points = [
        RoutePoint(b, snap[b]["x"], snap[b]["y"], round(snap[b]["capacity_litres"] * snap[b]["fill_level"] / 100.0, 2))
        for b in sorted(collected_bins)
        if b in snap
    ]
    route_b = fixed_order_route(depot, selected_points)
    baseline_b = _method_metrics(
        "Baseline B (same bins, fixed order)",
        "Exactly the bins selected by the agents, visited in predefined ID order (isolates the routing effect).",
        route_b.total_distance,
        [p.bin_id for p in selected_points],
        sum(p.volume for p in selected_points),
        eligible,
        urgent,
        truck_capacity,
        1 if selected_points else 0,
    )

    comparison = {
        "distance_saved_vs_baseline_a_pct": distance_saved(baseline_a["total_distance_km"], proposed["total_distance_km"]),
        "distance_saved_vs_baseline_b_pct": distance_saved(baseline_b["total_distance_km"], proposed["total_distance_km"]),
        "stops_avoided_vs_baseline_a": baseline_a["collection_stops"] - proposed["collection_stops"],
        "volume_difference_vs_baseline_a_l": round(proposed["waste_volume_collected_l"] - baseline_a["waste_volume_collected_l"], 2),
        "urgent_coverage_proposed_pct": proposed["urgent_coverage_pct"],
        "urgent_coverage_baseline_a_pct": baseline_a["urgent_coverage_pct"],
        "note": (
            "Distance savings must be read together with coverage: Baseline A empties every bin "
            "(including bins that did not need collection), while the proposed method only collects "
            "eligible bins that fit in one truck load. Nearest Neighbor is a heuristic and is not "
            "guaranteed to be optimal."
        ),
    }
    return {
        "urgent_bins": sorted(urgent),
        "eligible_bins": sorted(eligible),
        "proposed": proposed,
        "baseline_a": baseline_a,
        "baseline_b": baseline_b,
        "comparison": comparison,
        "routes": {
            "proposed": route,
            "baseline_a": plan_a.route.to_dict(),
            "baseline_b": route_b.to_dict(),
        },
    }
