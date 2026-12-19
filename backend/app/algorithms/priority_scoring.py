"""Utility (priority) scoring used by the Priority Scheduling Agent.

Priority Score = 0.55 × Fill + 0.20 × Location Sensitivity + 0.15 × Odor + 0.10 × Waiting Time Score
All factors are normalised to the range 0–100.
"""

from __future__ import annotations

import math

from app.knowledge.domain import PriorityLevel

WEIGHTS: dict[str, float] = {
    "fill_level": 0.55,
    "location_sensitivity": 0.20,
    "odor_risk": 0.15,
    "waiting_time": 0.10,
}

WAITING_TIME_HORIZON_HOURS = 72.0
CRITICAL_FILL_LEVEL = 95.0
CRITICAL_SCORE = 85.0
HIGH_SCORE = 65.0


def clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    if value is None or (isinstance(value, float) and math.isnan(value)):
        raise ValueError("Value must be a number")
    return max(low, min(high, float(value)))


def waiting_time_score(hours_since_collection: float) -> float:
    """Waiting Time Score = min((hours / 72) × 100, 100)."""
    hours = max(float(hours_since_collection), 0.0)
    return min((hours / WAITING_TIME_HORIZON_HOURS) * 100.0, 100.0)


def calculate_priority_score(
    fill_level: float, location_sensitivity: float, odor_risk: float, hours_since_collection: float
) -> tuple[float, dict[str, float]]:
    """Return the weighted utility score and its per-factor contributions."""
    factors = {
        "fill_level": clamp(fill_level),
        "location_sensitivity": clamp(location_sensitivity),
        "odor_risk": clamp(odor_risk),
        "waiting_time": waiting_time_score(hours_since_collection),
    }
    contributions = {key: round(WEIGHTS[key] * value, 2) for key, value in factors.items()}
    score = round(sum(WEIGHTS[key] * value for key, value in factors.items()), 2)
    breakdown = {f"{k}_value": round(v, 2) for k, v in factors.items()}
    breakdown.update({f"{k}_contribution": v for k, v in contributions.items()})
    return score, breakdown


def is_collection_eligible(
    fill_level: float,
    odor_risk: float,
    collection_threshold: float = 75.0,
    odor_threshold: float = 80.0,
    odor_min_fill: float = 50.0,
) -> tuple[bool, str]:
    """Eligibility rules shared by the monitoring and scheduling agents."""
    if fill_level > collection_threshold:
        return True, f"Fill level {fill_level:.1f}% is above the {collection_threshold:.0f}% collection threshold"
    if fill_level >= odor_min_fill and odor_risk >= odor_threshold:
        return True, (
            f"Odor rule: fill {fill_level:.1f}% ≥ {odor_min_fill:.0f}% and odor risk "
            f"{odor_risk:.1f}% ≥ {odor_threshold:.0f}%"
        )
    return False, (
        f"Fill level {fill_level:.1f}% is not above {collection_threshold:.0f}% and the odor rule "
        f"(fill ≥ {odor_min_fill:.0f}% and odor ≥ {odor_threshold:.0f}%) is not met"
    )


def classify_priority_level(fill_level: float, score: float, eligible: bool) -> PriorityLevel:
    if not eligible:
        return PriorityLevel.SKIPPED
    if fill_level >= CRITICAL_FILL_LEVEL or score >= CRITICAL_SCORE:
        return PriorityLevel.CRITICAL
    if score >= HIGH_SCORE:
        return PriorityLevel.HIGH
    return PriorityLevel.MEDIUM


def ranking_key(level: PriorityLevel, score: float, deferral_count: int, fill_level: float, bin_id: str):
    """Deterministic ranking: CRITICAL first, then score desc; ties broken by
    deferral count desc, fill level desc and finally bin id asc."""
    return (0 if level == PriorityLevel.CRITICAL else 1, -score, -deferral_count, -fill_level, bin_id)
