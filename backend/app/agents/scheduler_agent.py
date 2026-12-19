"""Agent 02 – Priority Scheduling Agent (Utility-Based Agent).

The agent evaluates every reported bin with a weighted utility function,
classifies its priority, ranks the candidates and negotiates collection with
the Route Truck Agent using PROPOSE / ACCEPT / REJECT messages.
"""

from __future__ import annotations

from typing import Any

from app.agents.base_agent import AgentState, BaseAgent
from app.algorithms.priority_scoring import (
    WEIGHTS,
    calculate_priority_score,
    classify_priority_level,
    ranking_key,
)
from app.communication.message import AgentMessage, Performative
from app.knowledge.domain import (
    LOCATION_SENSITIVITY,
    CollectionRequest,
    LocationType,
    Priority,
    PriorityLevel,
    RequestStatus,
)


class SchedulerAgent(BaseAgent):
    name = "SchedulerAgent"
    display_name = "Priority Scheduling Agent"
    architecture = "Utility-Based Agent"
    goal = "Prioritise eligible bins and allocate collection requests according to urgency."
    reasoning_method = (
        "Weighted utility: 0.55×Fill + 0.20×Location Sensitivity + 0.15×Odor + 0.10×Waiting Time; "
        "rule-based priority classes and deterministic ranking"
    )
    perceptions = ["INFORM observations from the Bin Monitoring Agent", "ACCEPT / REJECT responses",
                   "CONFIRM collection results", "FAILURE reports"]
    actions = ["Calculate priority", "Rank candidates", "Create collection schedule",
               "Send PROPOSE messages", "Reschedule deferred bins", "Send REQUEST to execute collection"]
    peas = {
        "performance": "Appropriate prioritisation and coverage of urgent bins",
        "environment": "Bin observations and collection requests",
        "actuators": "Collection schedules and PROPOSE messages",
        "sensors": "Monitoring messages and collection responses",
    }

    def __init__(self, truck_name: str = "RouteTruckAgent") -> None:
        super().__init__()
        self.truck_name = truck_name
        self.observations: dict[str, dict[str, Any]] = {}
        self.conversations: dict[str, str] = {}
        self.sensor_faults: dict[str, dict[str, Any]] = {}
        self.requests: dict[str, CollectionRequest] = {}
        self.proposal_ids: dict[str, str] = {}  # bin_id -> PROPOSE message id
        self.collected: dict[str, dict[str, Any]] = {}
        self.route_summary: dict[str, Any] | None = None
        self.execution_requested = False
        self.schedule_created = False

    # -- utility function ---------------------------------------------------
    @staticmethod
    def location_sensitivity(location_type: str) -> float:
        return LOCATION_SENSITIVITY[LocationType(location_type)]

    def calculate_priority(self, observation: dict[str, Any]) -> Priority:
        sensitivity = self.location_sensitivity(observation["location_type"])
        score, breakdown = calculate_priority_score(
            observation["fill_level"], sensitivity, observation["odor_risk"], observation["hours_since_collection"]
        )
        level = self.classify_priority(observation["fill_level"], score, bool(observation["collection_required"]))
        return Priority(score=score, level=level, components=breakdown)

    @staticmethod
    def classify_priority(fill_level: float, score: float, eligible: bool) -> PriorityLevel:
        return classify_priority_level(fill_level, score, eligible)

    @staticmethod
    def rank_candidates(requests: list[CollectionRequest]) -> list[CollectionRequest]:
        eligible = [r for r in requests if r.eligible]
        ranked = sorted(
            eligible,
            key=lambda r: ranking_key(r.priority.level, r.priority.score, r.deferral_count, r.fill_level, r.bin_id),
        )
        for i, req in enumerate(ranked, start=1):
            req.rank = i
        return ranked

    @staticmethod
    def explain(req: CollectionRequest) -> str:
        c = req.priority.components
        formula = (
            f"0.55×{c['fill_level_value']:.0f} + 0.20×{c['location_sensitivity_value']:.0f} + "
            f"0.15×{c['odor_risk_value']:.0f} + 0.10×{c['waiting_time_value']:.1f} = {req.priority.score:.2f}"
        )
        if not req.eligible:
            return f"Skipped – {req.eligibility_reason}. Utility {formula} (informational only)."
        if req.priority.level == PriorityLevel.CRITICAL:
            why = (
                f"fill level {req.fill_level:.0f}% ≥ 95%" if req.fill_level >= 95 else f"score ≥ 85"
            )
            cls = f"CRITICAL because {why}"
        elif req.priority.level == PriorityLevel.HIGH:
            cls = "HIGH because score ≥ 65"
        else:
            cls = "MEDIUM: eligible but score < 65"
        deferred = f" Previously deferred {req.deferral_count}×; reconsidered this cycle." if req.deferral_count else ""
        return f"Rank #{req.rank}: {cls}. Utility {formula}.{deferred}"

    # -- scheduling ------------------------------------------------------------
    def create_collection_schedule(self) -> list[CollectionRequest]:
        self.state = AgentState.REASONING
        requests: list[CollectionRequest] = []
        for bin_id in sorted(self.observations):
            obs = self.observations[bin_id]
            priority = self.calculate_priority(obs)
            req = CollectionRequest(
                bin_id=bin_id,
                conversation_id=self.conversations[bin_id],
                location_name=obs["location_name"],
                fill_level=obs["fill_level"],
                capacity_litres=obs["capacity_litres"],
                estimated_volume=round(obs["capacity_litres"] * obs["fill_level"] / 100.0, 2),
                priority=priority,
                eligible=bool(obs["collection_required"]),
                eligibility_reason=obs["reasoning"][-1] if obs.get("reasoning") else "",
                deferral_count=int(obs.get("deferral_count", 0)),
                x=obs["x"],
                y=obs["y"],
            )
            requests.append(req)
        self.rank_candidates(requests)
        for req in requests:
            req.priority.explanation = self.explain(req)
            req.status = RequestStatus.PROPOSED if req.eligible else RequestStatus.SKIPPED
            req.decision_reason = req.priority.explanation
            self.requests[req.bin_id] = req
            self.record_decision(
                req.bin_id,
                req.priority.level.value if req.eligible else "SKIPPED",
                req.priority.explanation,
                score=req.priority.score,
                rank=req.rank,
            )
        for bin_id, fault in sorted(self.sensor_faults.items()):
            self.record_decision(bin_id, "SKIPPED", f"Sensor fault reported by monitor: {fault['reason']}")
        self.schedule_created = True
        return self.ranked_requests()

    def ranked_requests(self) -> list[CollectionRequest]:
        return sorted((r for r in self.requests.values() if r.rank is not None), key=lambda r: r.rank or 0)

    def send_proposal(self, req: CollectionRequest) -> AgentMessage:
        self.state = AgentState.ACTING
        msg = self.send_message(
            self.truck_name,
            Performative.PROPOSE,
            {
                "bin_id": req.bin_id,
                "rank": req.rank,
                "priority_score": req.priority.score,
                "priority_level": req.priority.level.value,
                "fill_level": req.fill_level,
                "capacity_litres": req.capacity_litres,
                "x": req.x,
                "y": req.y,
                "location_name": req.location_name,
                "explanation": req.priority.explanation,
            },
            conversation_id=req.conversation_id,
        )
        self.proposal_ids[req.bin_id] = msg.message_id
        return msg

    def send_proposals(self) -> list[AgentMessage]:
        msgs = [self.send_proposal(r) for r in self.ranked_requests() if r.status == RequestStatus.PROPOSED]
        self.state = AgentState.WAITING
        return msgs

    def handle_response(self, message: AgentMessage) -> None:
        bin_id = message.content.get("bin_id")
        req = self.requests.get(bin_id)
        if req is None or self.proposal_ids.get(bin_id) != message.in_reply_to:
            self.record_decision(str(bin_id), "IGNORED", "Response does not match an open proposal.")
            return
        if message.performative == Performative.ACCEPT:
            req.status = RequestStatus.ACCEPTED
            req.decision_reason = (
                f"Accepted by truck: {message.content.get('reason', '')} " f"(rank #{req.rank})."
            ).strip()
            self.record_decision(bin_id, "ACCEPTED", req.decision_reason)
        elif message.performative == Performative.REJECT:
            self.reschedule_collection(req, message.content.get("reason", "rejected by truck"))

    def reschedule_collection(self, req: CollectionRequest, reason: str) -> None:
        req.status = RequestStatus.DEFERRED
        req.deferral_count += 1
        req.decision_reason = (
            f"Deferred: {reason}. The bin remains eligible and will be re-evaluated in the next cycle "
            f"(deferral #{req.deferral_count})."
        )
        self.record_decision(req.bin_id, "DEFERRED", req.decision_reason)

    @property
    def all_responses_received(self) -> bool:
        return all(r.status != RequestStatus.PROPOSED for r in self.requests.values())

    def request_execution(self) -> AgentMessage | None:
        if self.execution_requested or not self.all_responses_received:
            return None
        accepted = [r.bin_id for r in self.ranked_requests() if r.status == RequestStatus.ACCEPTED]
        self.execution_requested = True
        self.record_decision(
            "SCHEDULE",
            "REQUEST_EXECUTION",
            f"All proposals answered: {len(accepted)} accepted, "
            f"{sum(1 for r in self.requests.values() if r.status == RequestStatus.DEFERRED)} deferred. "
            "Requesting the truck to plan the route and collect.",
        )
        return self.send_message(
            self.truck_name, Performative.REQUEST, {"action": "execute_collection", "accepted_bins": accepted}
        )

    # -- message handling --------------------------------------------------------
    def handle_message(self, message: AgentMessage) -> None:
        p = message.performative
        c = message.content
        if p == Performative.INFORM and "fill_level" in c:
            self.observations[c["bin_id"]] = dict(c)
            self.conversations[c["bin_id"]] = message.conversation_id
        elif p == Performative.FAILURE and message.sender != self.truck_name:
            self.sensor_faults[c["bin_id"]] = {"reason": c.get("reason", "sensor failure"),
                                                "location_name": c.get("location_name", "")}
            self.conversations[c["bin_id"]] = message.conversation_id
        elif p in (Performative.ACCEPT, Performative.REJECT):
            self.handle_response(message)
        elif p == Performative.CONFIRM:
            if c.get("event") == "bin_collected":
                bin_id = c["bin_id"]
                self.collected[bin_id] = c
                if bin_id in self.requests:
                    req = self.requests[bin_id]
                    req.status = RequestStatus.COLLECTED
                    req.decision_reason = (
                        f"Collected at stop {c.get('stop_sequence')} – {c.get('collected_volume', 0):.1f} L."
                    )
                self.record_decision(bin_id, "COLLECTION_CONFIRMED", f"Truck confirmed collection of {bin_id}.")
            elif c.get("event") == "route_completed":
                self.route_summary = c
                self.state = AgentState.DONE
                self.record_decision("ROUTE", "ROUTE_CONFIRMED",
                                     f"Route completed: {c.get('stops', 0)} stops, {c.get('total_distance', 0):.2f} km.")
        elif p == Performative.FAILURE:
            bin_id = c.get("bin_id")
            if bin_id in self.requests:
                self.reschedule_collection(self.requests[bin_id], c.get("reason", "truck failure"))

    def run(self) -> list[AgentMessage]:
        """Autonomous cycle driven by the agent's current knowledge."""
        self.process_messages()
        sent: list[AgentMessage] = []
        if self.observations and not self.schedule_created:
            self.create_collection_schedule()
            sent.extend(self.send_proposals())
        elif self.schedule_created and not self.execution_requested and self.all_responses_received:
            msg = self.request_execution()
            if msg:
                sent.append(msg)
        return sent

    # -- reporting ----------------------------------------------------------
    def schedule_table(self) -> list[dict[str, Any]]:
        rows = []
        order = {r.bin_id: i for i, r in enumerate(self.ranked_requests())}
        for req in sorted(self.requests.values(), key=lambda r: (order.get(r.bin_id, 999), r.bin_id)):
            row = req.to_dict()
            row["weights"] = WEIGHTS
            rows.append(row)
        for bin_id, fault in sorted(self.sensor_faults.items()):
            rows.append({"bin_id": bin_id, "location_name": fault["location_name"],
                         "status": RequestStatus.SENSOR_FAULT.value, "eligible": False, "rank": None,
                         "eligibility_reason": "Sensor data invalid",
                         "decision_reason": f"Sensor fault: {fault['reason']}. Manual inspection required.",
                         "priority": None, "fill_level": None, "estimated_volume": None,
                         "capacity_litres": None, "deferral_count": 0, "conversation_id": self.conversations.get(bin_id)})
        return rows
