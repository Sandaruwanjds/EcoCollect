"""Abstract base class shared by all EcoCollect agents."""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections import deque
from datetime import datetime, timezone
from typing import Any

from app.communication.message import AgentMessage, Performative
from app.communication.message_bus import MessageBus


class AgentState:
    IDLE = "IDLE"
    PERCEIVING = "PERCEIVING"
    REASONING = "REASONING"
    WAITING = "WAITING"
    ACTING = "ACTING"
    DONE = "DONE"


class BaseAgent(ABC):
    name: str = "BaseAgent"
    display_name: str = "Base Agent"
    architecture: str = "Abstract"
    goal: str = ""
    reasoning_method: str = ""
    perceptions: list[str] = []
    actions: list[str] = []
    peas: dict[str, str] = {}

    def __init__(self) -> None:
        self.bus: MessageBus | None = None
        self.inbox: deque[AgentMessage] = deque()
        self.processed_ids: set[str] = set()
        self.state: str = AgentState.IDLE
        self.decisions: list[dict[str, Any]] = []
        self.messages_sent = 0
        self.messages_received = 0
        self.duplicates_ignored = 0

    # -- communication ------------------------------------------------------
    def attach(self, bus: MessageBus) -> None:
        self.bus = bus
        bus.register(self)

    def receive(self, message: AgentMessage) -> None:
        """Called by the message bus to place a message in this agent's own inbox."""
        self.inbox.append(message)

    def send_message(
        self,
        receiver: str,
        performative: Performative,
        content: dict[str, Any],
        conversation_id: str | None = None,
        in_reply_to: str | None = None,
    ) -> AgentMessage:
        if self.bus is None:
            raise RuntimeError(f"{self.name} is not attached to a message bus")
        kwargs: dict[str, Any] = {}
        if conversation_id:
            kwargs["conversation_id"] = conversation_id
        message = AgentMessage(
            sender=self.name,
            receiver=receiver,
            performative=performative,
            simulation_id=self.bus.simulation_id,
            content=content,
            in_reply_to=in_reply_to,
            **kwargs,
        )
        self.bus.send(message)
        self.messages_sent += 1
        return message

    def process_messages(self) -> int:
        """Process every message in the inbox exactly once."""
        handled = 0
        while self.inbox:
            message = self.inbox.popleft()
            if message.message_id in self.processed_ids:
                self.duplicates_ignored += 1
                continue
            if message.receiver != self.name:
                # defensive: never act on a message addressed to someone else
                continue
            self.processed_ids.add(message.message_id)
            if self.bus is not None and not self.bus.mark_processed(message.message_id, self.name):
                self.duplicates_ignored += 1
                continue
            self.messages_received += 1
            self.handle_message(message)
            handled += 1
        return handled

    @abstractmethod
    def handle_message(self, message: AgentMessage) -> None:
        """React to a single delivered message."""

    @abstractmethod
    def run(self) -> None:
        """Execute one autonomous reasoning cycle."""

    # -- reasoning trace -------------------------------------------------------
    def record_decision(self, subject: str, decision: str, explanation: str, **data: Any) -> dict[str, Any]:
        entry = {
            "agent": self.name,
            "subject": subject,
            "decision": decision,
            "explanation": explanation,
            "timestamp": datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"),
            "data": data,
        }
        self.decisions.append(entry)
        return entry

    @property
    def latest_decision(self) -> dict[str, Any] | None:
        return self.decisions[-1] if self.decisions else None

    def summary(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "state": self.state,
            "messages_sent": self.messages_sent,
            "messages_received": self.messages_received,
            "duplicates_ignored": self.duplicates_ignored,
            "decision_count": len(self.decisions),
            "latest_decision": self.latest_decision,
        }

    @classmethod
    def describe(cls) -> dict[str, Any]:
        return {
            "name": cls.name,
            "display_name": cls.display_name,
            "architecture": cls.architecture,
            "goal": cls.goal,
            "reasoning_method": cls.reasoning_method,
            "perceptions": list(cls.perceptions),
            "actions": list(cls.actions),
            "peas": dict(cls.peas),
        }
