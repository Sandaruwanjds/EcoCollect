"""Route planning algorithms on a simulated 2-D grid (kilometres).

* ``nearest_neighbor_order`` – greedy Nearest Neighbor heuristic.  It is fast
  and usually produces reasonable routes, but it does **not** guarantee a
  globally optimal tour.
* ``fixed_order_capacity_route`` – conventional fixed-schedule baseline that
  visits bins in a predefined order and returns to the depot to unload when
  the next bin would exceed the truck's capacity.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from app.knowledge.domain import Route, RouteStop

Point = tuple[float, float]


@dataclass(frozen=True)
class RoutePoint:
    bin_id: str
    x: float
    y: float
    volume: float = 0.0


def euclidean_distance(a: Point, b: Point) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def nearest_neighbor_order(depot: Point, points: Sequence[RoutePoint]) -> list[RoutePoint]:
    """Start at the depot, repeatedly visit the nearest unvisited point.

    Ties are broken deterministically by bin id. Duplicate bin ids are ignored.
    """
    unvisited: dict[str, RoutePoint] = {}
    for p in points:
        unvisited.setdefault(p.bin_id, p)
    order: list[RoutePoint] = []
    current = depot
    while unvisited:
        nxt = min(
            unvisited.values(),
            key=lambda p: (round(euclidean_distance(current, (p.x, p.y)), 9), p.bin_id),
        )
        order.append(nxt)
        current = (nxt.x, nxt.y)
        del unvisited[nxt.bin_id]
    return order


def build_route(depot: Point, ordered: Sequence[RoutePoint], algorithm: str) -> Route:
    """Depot → ordered bins → depot, with leg and cumulative distances/loads."""
    stops: list[RouteStop] = [RouteStop(0, "DEPOT", None, depot[0], depot[1], 0.0, 0.0, 0.0)]
    current = depot
    total = 0.0
    load = 0.0
    seen: set[str] = set()
    for p in ordered:
        if p.bin_id in seen:
            raise ValueError(f"Duplicate stop for {p.bin_id}")
        seen.add(p.bin_id)
        leg = euclidean_distance(current, (p.x, p.y))
        total += leg
        load += p.volume
        stops.append(RouteStop(len(stops), "BIN", p.bin_id, p.x, p.y, round(leg, 3), round(total, 3), round(load, 2)))
        current = (p.x, p.y)
    leg = euclidean_distance(current, depot)
    total += leg
    if ordered:
        stops.append(RouteStop(len(stops), "DEPOT", None, depot[0], depot[1], round(leg, 3), round(total, 3), round(load, 2)))
    return Route(algorithm=algorithm, stops=stops, total_distance=round(total, 3))


def nearest_neighbor_route(depot: Point, points: Sequence[RoutePoint]) -> Route:
    return build_route(depot, nearest_neighbor_order(depot, points), "Nearest Neighbor")


def fixed_order_route(depot: Point, points: Sequence[RoutePoint]) -> Route:
    """Visit points in the given (predefined) order – single trip."""
    return build_route(depot, list(points), "Fixed order")


@dataclass
class TripPlan:
    route: Route
    trips: list[dict]
    skipped: list[str]


def fixed_order_capacity_route(depot: Point, points: Sequence[RoutePoint], capacity: float) -> TripPlan:
    """Conventional baseline: visit every point in predefined order, returning
    to the depot to unload whenever the next bin would exceed capacity.
    A bin whose volume alone exceeds the truck capacity cannot be collected."""
    stops: list[RouteStop] = [RouteStop(0, "DEPOT", None, depot[0], depot[1], 0.0, 0.0, 0.0)]
    trips: list[dict] = []
    skipped: list[str] = []
    current = depot
    total = 0.0
    load = 0.0
    trip_bins: list[str] = []

    def add_stop(stop_type: str, bin_id: str | None, x: float, y: float, cumulative_load: float) -> None:
        nonlocal current, total
        leg = euclidean_distance(current, (x, y))
        total += leg
        stops.append(RouteStop(len(stops), stop_type, bin_id, x, y, round(leg, 3), round(total, 3), round(cumulative_load, 2)))
        current = (x, y)

    for p in points:
        if p.volume > capacity:
            skipped.append(p.bin_id)
            continue
        if load + p.volume > capacity + 1e-9:
            add_stop("DEPOT", None, depot[0], depot[1], load)
            trips.append({"trip": len(trips) + 1, "bins": trip_bins, "volume": round(load, 2)})
            trip_bins, load = [], 0.0
        load += p.volume
        trip_bins.append(p.bin_id)
        add_stop("BIN", p.bin_id, p.x, p.y, load)
    if trip_bins:
        add_stop("DEPOT", None, depot[0], depot[1], load)
        trips.append({"trip": len(trips) + 1, "bins": trip_bins, "volume": round(load, 2)})
    route = Route(algorithm="Fixed schedule (all bins, predefined order)", stops=stops, total_distance=round(total, 3))
    return TripPlan(route=route, trips=trips, skipped=skipped)
