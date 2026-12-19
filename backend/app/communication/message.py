"""FIPA-ACL-inspired agent message structure."""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Any


class Performative(str, Enum):
    INFORM = "INFORM"
    REQUEST = "REQUEST"
    PROPOSE = "PROPOSE"
    ACCEPT = "ACCEPT"
    REJECT = "REJECT"
    CONFIRM = "CONFIRM"
    FAILURE = "FAILURE"


def new_id() -> str:
    return str(uuid.uuid4())


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


@dataclass
class AgentMessage:
    sender: str
    receiver: str
    performative: Performative
    simulation_id: str
    content: dict[str, Any]
    conversation_id: str = field(default_factory=new_id)
    in_reply_to: str | None = None
    message_id: str = field(default_factory=new_id)
    timestamp: str = field(default_factory=now_iso)

    def __post_init__(self) -> None:
        if not isinstance(self.performative, Performative):
            self.performative = Performative(self.performative)
        if not isinstance(self.content, dict):
            raise TypeError("Message content must be a JSON object (dict)")

    def to_dict(self) -> dict[str, Any]:
        return {
            "message_id": self.message_id,
            "simulation_id": self.simulation_id,
            "sender": self.sender,
            "receiver": self.receiver,
            "performative": self.performative.value,
            "conversation_id": self.conversation_id,
            "in_reply_to": self.in_reply_to,
            "timestamp": self.timestamp,
            "content": self.content,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "AgentMessage":
        return cls(
            sender=data["sender"],
            receiver=data["receiver"],
            performative=Performative(data["performative"]),
            simulation_id=data["simulation_id"],
            content=dict(data.get("content") or {}),
            conversation_id=data["conversation_id"],
            in_reply_to=data.get("in_reply_to"),
            message_id=data["message_id"],
            timestamp=data["timestamp"],
        )
