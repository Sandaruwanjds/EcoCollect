"""Agent 03 – Route Optimization and Truck Agent (Goal-Based Agent).

Goal: collect the prioritised waste with a feasible (capacity-respecting) and
efficient route.  The agent evaluates whether each proposal keeps it on track
towards its goal (capacity feasibility), plans a Nearest Neighbor route over
accepted bins, simulates the collection and reports the results.
"""

from __future__ import annotations

from typing import Any

from app.agents.base_agent import AgentState, BaseAgent
from app.algorithms.route_optimization import RoutePoint, euclidean_distance, nearest_neighbor_route
from app.communication.message import AgentMessage, Performative
from app.knowledge.domain import CollectionRecord, CollectionStatus, Route
from app.simulation.environment import Environment

REQUIRED_PROPOSAL_FIELDS = ("bin_id", "rank", "fill_level", "capacity_litres", "x", "y")


class RouteTruckAgent(BaseAgent):
    name = "RouteTruckAgent"
    display_name = "Route Optimization & Truck Agent"
    architecture = "Goal-Based Agent"
    goal = "Collect prioritised waste using a feasible and efficient route without exceeding truck capacity."
    reasoning_method = (
        "Goal test on capacity feasibility (priority order), Nearest Neighbor route planning "
        "with Euclidean distance"
    )
    perceptions = ["PROPOSE messages", "Bin coordinates", "Truck capacity and committed load",
                   "REQUEST to execute collection"]
    actions = ["Accept / reject proposals", "Plan route", "Simulate collection", "Update bin conditions",
               "Send INFORM / CONFIRM collection results"]
    peas = {
        "performance": "Collection coverage, route distance and capacity utilisation",
        "environment": "Simulated city, truck, depot and waste bins",
        "actuators": "Route recommendations and simulated collection",
        "sensors": "Collection proposals, coordinates and truck capacity",
    }

    def __init__(self, environment: Environment, scheduler_name: str = "SchedulerAgent",
                 monitor_name: str = "BinMonitorAgent") -> None:
        super().__init__()
        self.environment = environment
        self.scheduler_name = scheduler_name
        self.monitor_name = monitor_name
        self.pending_proposals: list[AgentMessage] = []
        self.accepted: dict[str, dict[str, Any]] = {}  # bin_id -> proposal content + message ids
        self.rejected: dict[str, str] = {}
        self.committed_load = 0.0
        self.route: Route | None = None
        self.records: list[CollectionRecord] = []
        self.execution_request: AgentMessage | None = None
        self.collection_done = False

    @property
    def capacity(self) -> float:
        return self.environment.truck.capacity_litres

    # -- goal test ---------------------------------------------------------------
    @staticmethod
    def estimate_volume(capacity_litres: float, fill_level: float) -> float:
        """Waste Volume = Bin Capacity × Fill Level / 100."""
        return round(capacity_litres * fill_level / 100.0, 2)

    def check_capacity(self, volume: float) -> tuple[bool, str]:
        remaining = round(self.capacity - self.committed_load, 2)
        if volume > self.capacity:
            return False, f"estimated volume {volume:.1f} L exceeds total truck capacity {self.capacity:.0f} L"
        if volume > remaining + 1e-9:
            return False, (
                f"insufficient remaining capacity: needs {volume:.1f} L but only {remaining:.1f} L of "
                f"{self.capacity:.0f} L remain after higher-priority commitments"
            )
        return True, f"fits: {volume:.1f} L needed, {remaining:.1f} L available"

    def accept_collection(self, proposal: AgentMessage, volume: float, reason: str) -> AgentMessage:
        self.committed_load = round(self.committed_load + volume, 2)
        c = proposal.content
        self.accepted[c["bin_id"]] = {**c, "estimated_volume": volume, "proposal_id": proposal.message_id,
                                      "conversation_id": proposal.conversation_id}
        self.record_decision(c["bin_id"], "ACCEPT", f"Rank #{c['rank']}: {reason}. Committed load "
                             f"{self.committed_load:.1f}/{self.capacity:.0f} L.", volume=volume)
        return self.send_message(
            self.scheduler_name, Performative.ACCEPT,
            {"bin_id": c["bin_id"], "estimated_volume": volume, "committed_load": self.committed_load,
             "remaining_capacity": round(self.capacity - self.committed_load, 2), "reason": reason},
            conversation_id=proposal.conversation_id, in_reply_to=proposal.message_id,
        )

    def reject_collection(self, proposal: AgentMessage, volume: float | None, reason: str) -> AgentMessage:
        c = proposal.content
        self.rejected[str(c.get("bin_id"))] = reason
        self.record_decision(str(c.get("bin_id")), "REJECT", f"Rank #{c.get('rank')}: {reason}.", volume=volume)
        return self.send_message(
            self.scheduler_name, Performative.REJECT,
            {"bin_id": c.get("bin_id"), "estimated_volume": volume, "committed_load": self.committed_load,
             "remaining_capacity": round(self.capacity - self.committed_load, 2), "reason": reason},
            conversation_id=proposal.conversation_id, in_reply_to=proposal.message_id,
        )

    def evaluate_proposals(self) -> list[AgentMessage]:
        """Decide proposals in priority order (rank) so urgent bins claim capacity first."""
        self.state = AgentState.REASONING
        replies: list[AgentMessage] = []
        proposals = sorted(self.pending_proposals, key=lambda m: (m.content.get("rank") or 10**6, str(m.content.get("bin_id"))))
        self.pending_proposals = []
        for proposal in proposals:
            missing = [f for f in REQUIRED_PROPOSAL_FIELDS if proposal.content.get(f) is None]
            if missing:
                replies.append(self.reject_collection(proposal, None, f"invalid proposal, missing {', '.join(missing)}"))
                continue
            if proposal.content["bin_id"] in self.accepted:
                replies.append(self.reject_collection(proposal, None, "duplicate proposal for an already accepted bin"))
                continue
            volume = self.estimate_volume(proposal.content["capacity_litres"], proposal.content["fill_level"])
            ok, reason = self.check_capacity(volume)
            self.state = AgentState.ACTING
            replies.append(self.accept_collection(proposal, volume, reason) if ok
                           else self.reject_collection(proposal, volume, reason))
        self.state = AgentState.WAITING
        return replies

    # -- planning ----------------------------------------------------------------
    @staticmethod
    def calculate_distance(a: tuple[float, float], b: tuple[float, float]) -> float:
        return euclidean_distance(a, b)

    def optimize_route(self, bin_ids: list[str] | None = None) -> Route:
        self.state = AgentState.REASONING
        ids = bin_ids if bin_ids is not None else list(self.accepted)
        points = [
            RoutePoint(b, float(self.accepted[b]["x"]), float(self.accepted[b]["y"]),
                       float(self.accepted[b]["estimated_volume"]))
            for b in ids if b in self.accepted
        ]
        self.route = nearest_neighbor_route(self.environment.depot, points)
        self.record_decision(
            "ROUTE", "ROUTE_PLANNED",
            (f"Nearest Neighbor from depot: {' → '.join(['Depot', *self.route.bin_sequence, 'Depot'])}; "
             f"{self.route.total_distance:.2f} km (heuristic, not guaranteed optimal).")
            if points else "No accepted bins – the truck stays at the depot (0 km).",
            distance=self.route.total_distance,
        )
        return self.route

    # -- acting ----------------------------------------------------------------
    def simulate_collection(self) -> list[CollectionRecord]:
        if self.route is None:
            self.optimize_route()
        assert self.route is not None
        self.state = AgentState.ACTING
        env = self.environment
        load = 0.0
        for stop in self.route.stops:
            if stop.bin_id is None:
                continue
            waste_bin = env.bins[stop.bin_id]
            volume = waste_bin.estimated_volume
            info = self.accepted[stop.bin_id]
            if load + volume > self.capacity + 1e-9:
                # Should never happen because proposals were capacity-checked; report it honestly.
                self.send_message(self.scheduler_name, Performative.FAILURE,
                                  {"bin_id": stop.bin_id, "reason": "capacity would be exceeded at collection time"},
                                  conversation_id=info["conversation_id"])
                continue
            record = CollectionRecord(
                bin_id=stop.bin_id,
                truck_id=env.truck.truck_id,
                stop_sequence=stop.sequence,
                collected_volume=volume,
                fill_level_before=waste_bin.fill_level,
                odor_risk_before=waste_bin.odor_risk,
                priority_score=float(info.get("priority_score") or 0.0),
                priority_level=str(info.get("priority_level") or ""),
                collected_at=env.now,
            )
            load = round(load + volume, 2)
            # actuator: update the environment
            waste_bin.fill_level = 0.0
            waste_bin.odor_risk = 0.0
            waste_bin.last_collection_at = env.now
            waste_bin.collection_status = CollectionStatus.COLLECTED
            waste_bin.deferral_count = 0
            self.records.append(record)
            self.record_decision(stop.bin_id, "COLLECTED",
                                 f"Stop {stop.sequence}: collected {volume:.1f} L; load {load:.1f}/{self.capacity:.0f} L.")
            self.send_collection_result(record, info)
        env.truck.current_load = load
        self.collection_done = True
        summary = {
            "event": "route_completed",
            "stops": len(self.records),
            "total_distance": self.route.total_distance,
            "collected_volume": load,
            "truck_utilization": round(load / self.capacity * 100, 2) if self.capacity else 0.0,
            "bin_sequence": self.route.bin_sequence,
        }
        if self.execution_request is not None:
            self.send_message(self.scheduler_name, Performative.CONFIRM, summary,
                              conversation_id=self.execution_request.conversation_id,
                              in_reply_to=self.execution_request.message_id)
        self.state = AgentState.DONE
        return self.records

    def send_collection_result(self, record: CollectionRecord, info: dict[str, Any]) -> None:
        self.send_message(
            self.monitor_name, Performative.INFORM,
            {"event": "bin_collected", "bin_id": record.bin_id, "fill_level_after": 0.0, "odor_risk_after": 0.0,
             "collected_at": record.collected_at.isoformat()},
            conversation_id=info["conversation_id"],
        )
        self.send_message(
            self.scheduler_name, Performative.CONFIRM,
            {"event": "bin_collected", "bin_id": record.bin_id, "collected_volume": record.collected_volume,
             "stop_sequence": record.stop_sequence, "fill_level_before": record.fill_level_before},
            conversation_id=info["conversation_id"], in_reply_to=info["proposal_id"],
        )

    # -- message handling ----------------------------------------------------
    def handle_message(self, message: AgentMessage) -> None:
        if message.performative == Performative.PROPOSE:
            self.pending_proposals.append(message)
        elif message.performative == Performative.REQUEST and message.content.get("action") == "execute_collection":
            self.execution_request = message
            requested = [b for b in message.content.get("accepted_bins", []) if b in self.accepted]
            self.optimize_route(requested)

    def process_messages(self) -> int:
        handled = super().process_messages()
        if self.pending_proposals:
            self.evaluate_proposals()
        return handled

    def run(self) -> None:
        self.process_messages()
        if self.execution_request is not None and self.route is not None and not self.collection_done:
            self.simulate_collection()
