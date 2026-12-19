"""Shared domain model (knowledge representation) used by all three agents.

This module defines the common vocabulary – concepts, attributes and the
relationships between them – that the agents use when they reason and when
they exchange messages.  It is a lightweight, Python-based knowledge model
expressed with enumerations and dataclasses and serialisable to JSON.  It is
*not* a formal OWL ontology.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any


class WasteType(str, Enum):
    GENERAL = "GENERAL"  # ordinary municipal waste (incl. hospital surroundings – non-clinical)
    ORGANIC = "ORGANIC"
    PAPER = "PAPER"
    MIXED = "MIXED"
    RECYCLABLE = "RECYCLABLE"


class LocationType(str, Enum):
    HOSPITAL = "HOSPITAL"
    SCHOOL = "SCHOOL"
    MARKET = "MARKET"
    RAILWAY_STATION = "RAILWAY_STATION"
    BUS_STATION = "BUS_STATION"
    CIVIC = "CIVIC"
    COMMERCIAL = "COMMERCIAL"
    RESIDENTIAL = "RESIDENTIAL"
    PARK = "PARK"


#: Location sensitivity (0–100) – how important it is to keep the surroundings clean.
LOCATION_SENSITIVITY: dict[LocationType, float] = {
    LocationType.HOSPITAL: 100.0,
    LocationType.SCHOOL: 90.0,
    LocationType.MARKET: 85.0,
    LocationType.RAILWAY_STATION: 75.0,
    LocationType.BUS_STATION: 75.0,  # assumption: transport hub like a railway station
    LocationType.CIVIC: 70.0,  # assumption
    LocationType.COMMERCIAL: 70.0,  # assumption
    LocationType.RESIDENTIAL: 60.0,
    LocationType.PARK: 50.0,
}


class SensorStatus(str, Enum):
    ONLINE = "ONLINE"
    FAULTY = "FAULTY"


class BinCondition(str, Enum):
    NORMAL = "NORMAL"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class PriorityLevel(str, Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    SKIPPED = "SKIPPED"


class CollectionStatus(str, Enum):
    PENDING = "PENDING"  # not yet assessed since last change
    NOT_REQUIRED = "NOT_REQUIRED"  # assessed, below eligibility rules
    COLLECTED = "COLLECTED"  # collected in the latest cycle
    DEFERRED = "DEFERRED"  # eligible but rejected (capacity) – reconsidered next cycle
    SENSOR_FAULT = "SENSOR_FAULT"  # sensor data invalid – needs inspection


class RequestStatus(str, Enum):
    SKIPPED = "SKIPPED"
    PROPOSED = "PROPOSED"
    ACCEPTED = "ACCEPTED"
    DEFERRED = "DEFERRED"  # rejected by the truck agent and rescheduled
    COLLECTED = "COLLECTED"
    SENSOR_FAULT = "SENSOR_FAULT"


@dataclass
class Location:
    name: str
    location_type: LocationType
    x: float
    y: float

    @property
    def sensitivity(self) -> float:
        return LOCATION_SENSITIVITY[self.location_type]


@dataclass
class WasteBin:
    bin_id: str
    location: Location
    waste_type: WasteType
    capacity_litres: float
    fill_level: float
    odor_risk: float
    last_collection_at: datetime
    sensor_status: SensorStatus = SensorStatus.ONLINE
    fill_rate_per_hour: float = 1.0
    odor_rate_per_hour: float = 0.5
    collection_status: CollectionStatus = CollectionStatus.PENDING
    deferral_count: int = 0

    def hours_since_collection(self, now: datetime) -> float:
        return max((now - self.last_collection_at).total_seconds() / 3600.0, 0.0)

    @property
    def estimated_volume(self) -> float:
        """Waste Volume = Bin Capacity × Fill Level / 100."""
        return round(self.capacity_litres * self.fill_level / 100.0, 2)


@dataclass
class Truck:
    truck_id: str
    capacity_litres: float
    depot_x: float = 0.0
    depot_y: float = 0.0
    current_load: float = 0.0

    @property
    def remaining_capacity(self) -> float:
        return round(self.capacity_litres - self.current_load, 2)


@dataclass
class Priority:
    score: float
    level: PriorityLevel
    components: dict[str, float] = field(default_factory=dict)
    explanation: str = ""


@dataclass
class CollectionRequest:
    bin_id: str
    conversation_id: str
    location_name: str
    fill_level: float
    capacity_litres: float
    estimated_volume: float
    priority: Priority
    eligible: bool
    eligibility_reason: str
    rank: int | None = None
    status: RequestStatus = RequestStatus.SKIPPED
    decision_reason: str = ""
    deferral_count: int = 0
    x: float = 0.0
    y: float = 0.0

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["priority"]["level"] = self.priority.level.value
        data["status"] = self.status.value
        return data


@dataclass
class RouteStop:
    sequence: int
    stop_type: str  # DEPOT | BIN
    bin_id: str | None
    x: float
    y: float
    leg_distance: float
    cumulative_distance: float
    cumulative_load: float

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class Route:
    algorithm: str
    stops: list[RouteStop]
    total_distance: float

    @property
    def bin_sequence(self) -> list[str]:
        return [s.bin_id for s in self.stops if s.bin_id]

    def to_dict(self) -> dict[str, Any]:
        return {
            "algorithm": self.algorithm,
            "total_distance": self.total_distance,
            "bin_sequence": self.bin_sequence,
            "stops": [s.to_dict() for s in self.stops],
        }


@dataclass
class CollectionRecord:
    bin_id: str
    truck_id: str
    stop_sequence: int
    collected_volume: float
    fill_level_before: float
    odor_risk_before: float
    priority_score: float
    priority_level: str
    collected_at: datetime

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["collected_at"] = self.collected_at.isoformat()
        return data


def shared_vocabulary() -> dict[str, Any]:
    """Structured JSON description of the shared vocabulary and relationships."""
    return {
        "description": (
            "Lightweight shared domain model (Python dataclasses + enumerations). "
            "Not a formal OWL ontology."
        ),
        "concepts": {
            "WasteBin": ["bin_id", "location", "waste_type", "capacity_litres", "fill_level", "odor_risk",
                         "last_collection_at", "sensor_status", "collection_status"],
            "Location": ["name", "location_type", "x", "y", "sensitivity"],
            "WasteType": [w.value for w in WasteType],
            "Truck": ["truck_id", "capacity_litres", "depot_x", "depot_y", "current_load"],
            "CollectionRequest": ["bin_id", "conversation_id", "rank", "priority", "estimated_volume", "status"],
            "Priority": ["score", "level", "components", "explanation"],
            "Route": ["algorithm", "stops", "total_distance"],
            "AgentMessage": ["message_id", "simulation_id", "sender", "receiver", "performative",
                             "conversation_id", "in_reply_to", "timestamp", "content"],
            "CollectionRecord": ["bin_id", "truck_id", "stop_sequence", "collected_volume", "collected_at"],
        },
        "relationships": [
            {"subject": "WasteBin", "relation": "locatedAt", "object": "Location"},
            {"subject": "WasteBin", "relation": "contains", "object": "WasteType"},
            {"subject": "CollectionRequest", "relation": "concerns", "object": "WasteBin"},
            {"subject": "CollectionRequest", "relation": "hasPriority", "object": "Priority"},
            {"subject": "Route", "relation": "visits", "object": "WasteBin"},
            {"subject": "Route", "relation": "assignedTo", "object": "Truck"},
            {"subject": "CollectionRecord", "relation": "records", "object": "WasteBin"},
            {"subject": "CollectionRecord", "relation": "performedBy", "object": "Truck"},
            {"subject": "AgentMessage", "relation": "carries", "object": "CollectionRequest | observation | result"},
        ],
        "enumerations": {
            "LocationType": {k.value: v for k, v in LOCATION_SENSITIVITY.items()},
            "BinCondition": [c.value for c in BinCondition],
            "PriorityLevel": [p.value for p in PriorityLevel],
            "CollectionStatus": [c.value for c in CollectionStatus],
            "RequestStatus": [r.value for r in RequestStatus],
            "SensorStatus": [s.value for s in SensorStatus],
        },
    }
