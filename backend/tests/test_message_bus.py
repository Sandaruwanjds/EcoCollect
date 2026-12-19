"""Tests for the structured message bus and agent inbox delivery."""

from __future__ import annotations

import pytest

from app.agents.base_agent import BaseAgent
from app.communication.message import AgentMessage, Performative
from app.communication.message_bus import (
    DuplicateMessageError,
    InvalidMessageError,
    InvalidRecipientError,
    InvalidSenderError,
    MessageBus,
)


class DummyAgent(BaseAgent):
    def __init__(self, name: str) -> None:
        super().__init__()
        self.name = name
        self.received_log: list[AgentMessage] = []

    def handle_message(self, message: AgentMessage) -> None:
        self.received_log.append(message)

    def run(self) -> None:
        self.process_messages()


def test_message_delivery_and_duplicate_prevention():
    bus = MessageBus("SIM-BUS-1")
    a = DummyAgent("AgentA")
    b = DummyAgent("AgentB")
    a.attach(bus)
    b.attach(bus)

    msg = a.send_message("AgentB", Performative.INFORM, {"hello": "world"})
    assert bus.pending_count == 1
    assert bus.deliver_all() == 1
    assert bus.pending_count == 0
    assert b.process_messages() == 1
    assert len(b.received_log) == 1
    assert bus.get(msg.message_id).processed is True

    # Sending the same message_id twice is rejected
    with pytest.raises(DuplicateMessageError):
        bus.send(msg)

    # Re-injecting into inbox does not reprocess it
    b.receive(msg)
    assert b.process_messages() == 0
    assert b.duplicates_ignored == 1
    assert len(b.received_log) == 1


def test_invalid_sender_recipient_and_self_send():
    bus = MessageBus("SIM-BUS-2")
    a = DummyAgent("AgentA")
    a.attach(bus)

    with pytest.raises(InvalidRecipientError):
        a.send_message("UnknownAgent", Performative.INFORM, {})

    with pytest.raises(InvalidRecipientError):
        a.send_message("AgentA", Performative.INFORM, {})

    with pytest.raises(InvalidSenderError):
        bus.send(AgentMessage(sender="Ghost", receiver="AgentA", performative=Performative.INFORM,
                              simulation_id="SIM-BUS-2", content={}))

    b = DummyAgent("AgentB")
    b.attach(bus)
    with pytest.raises(InvalidMessageError):
        bus.send(AgentMessage(sender="AgentA", receiver="AgentB", performative=Performative.INFORM,
                              simulation_id="WRONG-SIM", content={}))
