"""Structured message bus with independent agent inboxes.

* ``send`` validates a message (registered sender/recipient, performative,
  simulation id, unique message id) and places it in an outgoing queue.
* ``deliver_all`` moves queued messages into each recipient's own inbox.
* Recipients process their inbox and report processing back to the bus via
  ``mark_processed`` (the bus refuses to mark a message processed twice).
* Every lifecycle event is forwarded to an optional listener so that the
  simulation engine can persist the *real* messages in SQLite.
"""

from __future__ import annotations

from collections import deque
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Protocol

from app.communication.message import AgentMessage, Performative, now_iso

if TYPE_CHECKING:  # pragma: no cover
    pass


class MessageBusError(Exception):
    """Base class for message-bus errors."""


class InvalidRecipientError(MessageBusError):
    pass


class InvalidSenderError(MessageBusError):
    pass


class DuplicateMessageError(MessageBusError):
    pass


class InvalidMessageError(MessageBusError):
    pass


class InboxOwner(Protocol):
    name: str

    def receive(self, message: AgentMessage) -> None: ...


@dataclass
class MessageRecord:
    message: AgentMessage
    sequence: int
    stage: str
    delivered: bool = False
    delivered_at: str | None = None
    processed: bool = False
    processed_at: str | None = None
    processed_by: str | None = None


@dataclass
class BusStats:
    sent: dict[str, int] = field(default_factory=dict)
    received: dict[str, int] = field(default_factory=dict)
    rejected: int = 0
    duplicates_blocked: int = 0


Listener = Callable[[str, MessageRecord], None]


class MessageBus:
    def __init__(self, simulation_id: str, listener: Listener | None = None) -> None:
        self.simulation_id = simulation_id
        self._agents: dict[str, InboxOwner] = {}
        self._outgoing: deque[MessageRecord] = deque()
        self._records: dict[str, MessageRecord] = {}
        self._order: list[str] = []
        self._listener = listener
        self.stage = ""
        self.stats = BusStats()

    # -- registry ---------------------------------------------------------
    def register(self, agent: InboxOwner) -> None:
        if agent.name in self._agents:
            raise MessageBusError(f"Agent '{agent.name}' is already registered")
        self._agents[agent.name] = agent

    @property
    def agent_names(self) -> list[str]:
        return list(self._agents)

    # -- sending ----------------------------------------------------------
    def send(self, message: AgentMessage) -> AgentMessage:
        if message.sender not in self._agents:
            self.stats.rejected += 1
            raise InvalidSenderError(f"Unknown sender '{message.sender}'")
        if message.receiver not in self._agents:
            self.stats.rejected += 1
            raise InvalidRecipientError(f"Unknown recipient '{message.receiver}'")
        if message.receiver == message.sender:
            self.stats.rejected += 1
            raise InvalidRecipientError("An agent cannot send a message to itself")
        if message.simulation_id != self.simulation_id:
            self.stats.rejected += 1
            raise InvalidMessageError("Message belongs to a different simulation run")
        if not isinstance(message.performative, Performative):
            self.stats.rejected += 1
            raise InvalidMessageError(f"Unsupported performative '{message.performative}'")
        if message.message_id in self._records:
            self.stats.duplicates_blocked += 1
            raise DuplicateMessageError(f"Message '{message.message_id}' has already been sent")
        if message.in_reply_to is not None and message.in_reply_to not in self._records:
            self.stats.rejected += 1
            raise InvalidMessageError(f"in_reply_to refers to unknown message '{message.in_reply_to}'")

        record = MessageRecord(message=message, sequence=len(self._order) + 1, stage=self.stage)
        self._records[message.message_id] = record
        self._order.append(message.message_id)
        self._outgoing.append(record)
        self.stats.sent[message.sender] = self.stats.sent.get(message.sender, 0) + 1
        self._emit("sent", record)
        return message

    # -- delivery ---------------------------------------------------------
    def deliver_all(self) -> int:
        """Deliver every queued message to its recipient's inbox."""
        delivered = 0
        while self._outgoing:
            record = self._outgoing.popleft()
            receiver = self._agents[record.message.receiver]
            receiver.receive(record.message)
            record.delivered = True
            record.delivered_at = now_iso()
            self.stats.received[record.message.receiver] = self.stats.received.get(record.message.receiver, 0) + 1
            self._emit("delivered", record)
            delivered += 1
        return delivered

    @property
    def pending_count(self) -> int:
        return len(self._outgoing)

    def mark_processed(self, message_id: str, agent_name: str) -> bool:
        """Mark a message processed. Returns False if it was already processed."""
        record = self._records.get(message_id)
        if record is None:
            raise InvalidMessageError(f"Unknown message '{message_id}'")
        if record.message.receiver != agent_name:
            raise InvalidRecipientError(f"'{agent_name}' is not the recipient of message '{message_id}'")
        if record.processed:
            self.stats.duplicates_blocked += 1
            return False
        record.processed = True
        record.processed_at = now_iso()
        record.processed_by = agent_name
        self._emit("processed", record)
        return True

    # -- inspection -------------------------------------------------------
    def history(self) -> list[AgentMessage]:
        return [self._records[mid].message for mid in self._order]

    def records(self) -> list[MessageRecord]:
        return [self._records[mid] for mid in self._order]

    def get(self, message_id: str) -> MessageRecord | None:
        return self._records.get(message_id)

    def _emit(self, event: str, record: MessageRecord) -> None:
        if self._listener is not None:
            self._listener(event, record)
