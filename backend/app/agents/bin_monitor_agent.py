"""Agent 01 – Bin Monitoring Agent (Simple Reflex Agent).

The agent maps each current percept directly to an action through
condition–action rules.  It keeps no model of history for its decisions
(beliefs about collected bins are kept only for reporting).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any

from app.agents.base_agent import AgentState, BaseAgent
from app.algorithms.priority_scoring import is_collection_eligible
from app.communication.message import AgentMessage, Performative, new_id
from app.knowledge.domain import BinCondition, SensorStatus
from app.simulation.environment import Environment

#: Condition–action rules for fill-level classification (evaluated top-down).
CONDITION_RULES: list[tuple[str, BinCondition]] = [
    ("fill_level >= 95", BinCondition.CRITICAL),
    ("75 < fill_level < 95", BinCondition.HIGH),
    ("50 <= fill_level <= 75", BinCondition.MODERATE),
    ("fill_level < 50", BinCondition.NORMAL),
]


def classify_fill_level(fill_level: float) -> tuple[BinCondition, str]:
    """Pure classification function (also used by the API for live display)."""
    if fill_level >= 95:
        return BinCondition.CRITICAL, f"IF fill ≥ 95% THEN CRITICAL (fill = {fill_level:.1f}%)"
    if fill_level > 75:
        return BinCondition.HIGH, f"IF 75% < fill < 95% THEN HIGH (fill = {fill_level:.1f}%)"
    if fill_level >= 50:
        return BinCondition.MODERATE, f"IF 50% ≤ fill ≤ 75% THEN MODERATE (fill = {fill_level:.1f}%)"
    return BinCondition.NORMAL, f"IF fill < 50% THEN NORMAL (fill = {fill_level:.1f}%)"


@dataclass
class Percept:
    bin_id: str
    location_name: str
    location_type: str
    x: float
    y: float
    waste_type: str
    capacity_litres: float
    fill_level: float
    odor_risk: float
    hours_since_collection: float
    sensor_status: str
    deferral_count: int


class BinMonitorAgent(BaseAgent):
    name = "BinMonitorAgent"
    display_name = "Bin Monitoring Agent"
    architecture = "Simple Reflex Agent"
    goal = "Identify waste bins that require collection."
    reasoning_method = "Condition–action rules on the current percept (fill level and odor thresholds)"
    perceptions = ["Waste fill percentage", "Waste type", "Odor risk", "Location", "Time since previous collection"]
    actions = ["Classify bin condition", "Identify collection need", "Generate alerts",
               "Send INFORM / FAILURE messages to the Scheduling Agent"]
    peas = {
        "performance": "Correct detection and classification of bins requiring collection",
        "environment": "Simulated urban waste bins",
        "actuators": "Alerts and INFORM messages",
        "sensors": "Simulated fill-level and odor data",
    }

    def __init__(self, environment: Environment, scheduler_name: str = "SchedulerAgent") -> None:
        super().__init__()
        self.environment = environment
        self.scheduler_name = scheduler_name
        self.alerts: list[dict[str, Any]] = []
        self.observations: dict[str, dict[str, Any]] = {}
        self.collected_confirmations: list[str] = []
        self.conversations: dict[str, str] = {}

    # -- sensing -----------------------------------------------------------
    def perceive(self) -> list[Percept]:
        self.state = AgentState.PERCEIVING
        env = self.environment
        return [
            Percept(
                bin_id=b.bin_id,
                location_name=b.location.name,
                location_type=b.location.location_type.value,
                x=b.location.x,
                y=b.location.y,
                waste_type=b.waste_type.value,
                capacity_litres=b.capacity_litres,
                fill_level=b.fill_level,
                odor_risk=b.odor_risk,
                hours_since_collection=round(b.hours_since_collection(env.now), 2),
                sensor_status=b.sensor_status.value,
                deferral_count=b.deferral_count,
            )
            for b in sorted(env.bins.values(), key=lambda b: b.bin_id)
        ]

    @staticmethod
    def validate_sensor_data(percept: Percept) -> tuple[bool, list[str]]:
        issues: list[str] = []
        if percept.sensor_status != SensorStatus.ONLINE.value:
            issues.append(f"sensor status is {percept.sensor_status}")
        for label, value in (("fill level", percept.fill_level), ("odor risk", percept.odor_risk)):
            if value is None or not isinstance(value, (int, float)) or math.isnan(value):
                issues.append(f"{label} reading is missing")
            elif not 0 <= value <= 100:
                issues.append(f"{label} reading {value} is outside 0–100%")
        if percept.capacity_litres is None or percept.capacity_litres <= 0:
            issues.append("bin capacity must be positive")
        return (not issues, issues)

    # -- reflex rules --------------------------------------------------------
    @staticmethod
    def classify_bin(percept: Percept) -> tuple[BinCondition, str]:
        return classify_fill_level(percept.fill_level)

    def detect_collection_need(self, percept: Percept) -> tuple[bool, str]:
        env = self.environment
        return is_collection_eligible(
            percept.fill_level,
            percept.odor_risk,
            env.threshold("collection_threshold"),
            env.threshold("odor_threshold"),
            env.threshold("odor_min_fill"),
        )

    # -- communication -------------------------------------------------------
    def handle_message(self, message: AgentMessage) -> None:
        if message.performative == Performative.INFORM and message.content.get("event") == "bin_collected":
            bin_id = message.content["bin_id"]
            self.collected_confirmations.append(bin_id)
            self.observations.setdefault(bin_id, {})["fill_level"] = message.content.get("fill_level_after", 0.0)
            self.alerts = [a for a in self.alerts if a["bin_id"] != bin_id]
            self.record_decision(
                bin_id,
                "BELIEF_UPDATED",
                f"Truck reported {bin_id} collected; fill level now "
                f"{message.content.get('fill_level_after', 0.0):.0f}%. Alert cleared.",
            )

    def run(self) -> list[AgentMessage]:
        """One reflex cycle: perceive → validate → classify → detect → act (send)."""
        self.process_messages()
        sent: list[AgentMessage] = []
        for percept in self.perceive():
            self.state = AgentState.REASONING
            valid, issues = self.validate_sensor_data(percept)
            conversation_id = new_id()
            self.conversations[percept.bin_id] = conversation_id
            if not valid:
                reason = "; ".join(issues)
                self.alerts.append({"bin_id": percept.bin_id, "level": "SENSOR", "message": f"Sensor fault: {reason}"})
                self.record_decision(percept.bin_id, "SENSOR_FAULT",
                                     f"Rule: IF sensor data invalid THEN raise alert and report FAILURE ({reason}).")
                self.state = AgentState.ACTING
                sent.append(self.send_message(
                    self.scheduler_name, Performative.FAILURE,
                    {"bin_id": percept.bin_id, "reason": reason, "location_name": percept.location_name,
                     "action": "monitor_bin", "recommendation": "Manual inspection required"},
                    conversation_id=conversation_id,
                ))
                continue

            condition, rule = self.classify_bin(percept)
            need, need_reason = self.detect_collection_need(percept)
            reasoning = [rule, ("COLLECT: " if need else "NO COLLECTION: ") + need_reason]
            if need:
                self.alerts.append({
                    "bin_id": percept.bin_id,
                    "level": condition.value,
                    "message": f"{percept.location_name} bin requires collection ({percept.fill_level:.0f}% full)",
                })
            self.observations[percept.bin_id] = {"fill_level": percept.fill_level, "condition": condition.value}
            self.record_decision(
                percept.bin_id,
                f"{condition.value}{' / COLLECTION REQUIRED' if need else ''}",
                " → ".join(reasoning),
                fill_level=percept.fill_level,
                odor_risk=percept.odor_risk,
            )
            self.state = AgentState.ACTING
            sent.append(self.send_message(
                self.scheduler_name,
                Performative.INFORM,
                {
                    "bin_id": percept.bin_id,
                    "location_name": percept.location_name,
                    "location_type": percept.location_type,
                    "x": percept.x,
                    "y": percept.y,
                    "waste_type": percept.waste_type,
                    "capacity_litres": percept.capacity_litres,
                    "fill_level": percept.fill_level,
                    "odor_risk": percept.odor_risk,
                    "hours_since_collection": percept.hours_since_collection,
                    "deferral_count": percept.deferral_count,
                    "condition": condition.value,
                    "collection_required": need,
                    "reasoning": reasoning,
                },
                conversation_id=conversation_id,
            ))
        self.state = AgentState.WAITING
        return sent
