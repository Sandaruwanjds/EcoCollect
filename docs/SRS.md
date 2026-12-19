# Software Requirements Specification (SRS) — EcoCollect

## 1. Problem Statement

Conventional municipal waste collection typically follows static, fixed schedules in which trucks visit every waste bin in a predetermined order regardless of actual fill levels or sanitation urgency. This leads to:

1. **Unnecessary stops** at nearly empty bins, increasing travel distance and fuel usage.
2. **Delayed collection** of rapidly filling or high-odor bins in sensitive public locations (such as hospital surroundings, markets, and schools).
3. **Poor capacity utilization** when trucks are dispatched without estimating expected waste volumes in advance.

EcoCollect addresses these problems by modelling waste collection as a **Multi-Agent System (MAS)** with three cooperating autonomous agents that dynamically monitor, prioritize, negotiate, and route collections.

## 2. Project Objectives

1. Develop an intelligent waste monitoring mechanism (`BinMonitorAgent`).
2. Implement priority-based collection scheduling (`SchedulerAgent`).
3. Develop capacity-aware route planning (`RouteTruckAgent`).
4. Demonstrate structured communication and cooperation between autonomous software agents (`MessageBus`).
5. Evaluate the proposed system fairly against conventional fixed-schedule baselines.
6. Provide a responsive, interactive monitoring dashboard connected to a persistent backend.

## 3. Functional Requirements

| ID | Requirement | Implementation |
|---|---|---|
| FR-01 | Maintain a simulated dataset of 10 urban waste bins with fill level, odor risk, capacity, coordinates, waste type, location sensitivity, and collection history. | `data/waste_bins.csv`, `waste_bins` SQLite table |
| FR-02 | Classify bin fill levels into Normal (<50%), Moderate (50–75%), High (>75% and <95%), and Critical (95–100%). | `BinMonitorAgent.classify_bin()` |
| FR-03 | Detect collection eligibility when fill > threshold (default 75%) OR (fill ≥ 50% AND odor risk ≥ 80%). | `BinMonitorAgent.detect_collection_need()` |
| FR-04 | Compute normalized utility-based priority scores using the weighted formula and classify into CRITICAL, HIGH, MEDIUM, or SKIPPED. | `SchedulerAgent.calculate_priority()` |
| FR-05 | Rank CRITICAL bins first, then descending priority score with deterministic tie-breaking, and generate human-readable explanations. | `SchedulerAgent.rank_candidates()`, `explain()` |
| FR-06 | Enforce truck capacity constraints (default 2500 L); accept feasible proposals and reject infeasible ones with explicit reasons. | `RouteTruckAgent.check_capacity()`, `accept_collection()`, `reject_collection()` |
| FR-07 | Reconsider deferred (rejected) bins during subsequent simulation cycles. | `SchedulerAgent.reschedule_collection()`, `deferral_count` |
| FR-08 | Plan a collection route from depot `(0,0)` through all accepted bins and back to depot using Nearest Neighbor with Euclidean distance. | `RouteTruckAgent.optimize_route()` |
| FR-09 | Simulate waste collection: reset collected bin fill level and odor risk to 0, update last collection time, and persist collection records. | `RouteTruckAgent.simulate_collection()` |
| FR-10 | Deliver all inter-agent messages through a structured message bus with independent inboxes, recipient validation, duplicate prevention, and SQLite persistence. | `MessageBus`, `agent_messages` table |
| FR-11 | Support full runs, 12-stage step-by-step execution, deterministic randomization, time advancement, environment reset, and 6 predefined scenarios. | `SimulationEngine`, `/api/simulation/*` |
| FR-12 | Compute fair evaluation metrics against Baseline A (all bins, fixed order, capacity-aware depot returns) and Baseline B (same selected bins, fixed order). | `services/metrics.py` |
| FR-13 | Provide an interactive 11-page React dashboard with sensor editing, SVG city map replay, message console, and JSON/CSV export. | `frontend/src/` |

## 4. Non-Functional Requirements

- **Reproducibility**: Deterministic tie-breaking, fixed simulation epoch, and configurable random seed.
- **Data Integrity**: SQLite foreign keys enabled (`PRAGMA foreign_keys=ON`), check constraints on sensor ranges, and transactional updates.
- **Concurrency Safety**: Non-blocking mutex lock prevents overlapping simulation runs (`HTTP 409 Conflict`).
- **Usability & Accessibility**: Responsive light/dark theme, clear empty states, color-coded badges, and readable explanations for every agent decision.
- **Zero External Cost**: Runs 100% locally with open-source libraries; no paid APIs, cloud services, or external LLMs.
- **Transparency**: Dataset clearly labelled synthetic; Nearest Neighbor explicitly documented as a heuristic rather than globally optimal.
