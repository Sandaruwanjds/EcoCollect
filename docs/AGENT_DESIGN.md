# Intelligent Agent Design, PEAS & Knowledge Representation

## 1. Agent 01 — Bin Monitoring Agent (`BinMonitorAgent`)

- **Architecture**: Simple Reflex Agent.
- **Goal**: Identify waste bins requiring collection based on current sensor percepts.
- **Condition–Action Rules**:
  - `fill_level >= 95%` → `CRITICAL`
  - `75% < fill_level < 95%` → `HIGH`
  - `50% <= fill_level <= 75%` → `MODERATE`
  - `fill_level < 50%` → `NORMAL`
- **Eligibility Rules**:
  - Eligible if `fill_level > collection_threshold` (default `75%`), **OR**
  - Eligible if `fill_level >= 50%` **AND** `odor_risk >= 80%`.
- **Sensor Validation**: Rejects `FAULTY` sensors, NaN/missing readings, or values outside `0–100%`, emitting a `FAILURE` message to `SchedulerAgent`.

### PEAS Model
| Component | Specification |
|---|---|
| **Performance** | Correct detection and classification of bins requiring collection |
| **Environment** | Simulated urban waste bins |
| **Actuators** | Alerts and `INFORM` / `FAILURE` messages |
| **Sensors** | Simulated fill-level, odor risk, and sensor health data |

---

## 2. Agent 02 — Priority Scheduling Agent (`SchedulerAgent`)

- **Architecture**: Utility-Based Agent.
- **Goal**: Prioritize eligible waste bins and allocate collection requests according to urgency.
- **Utility Function**:
  $$\text{Priority Score} = (0.55 \times \text{Fill}) + (0.20 \times \text{Location Sensitivity}) + (0.15 \times \text{Odor Risk}) + (0.10 \times \text{Waiting Time Score})$$
  where $\text{Waiting Time Score} = \min\left(\frac{\text{Hours Since Collection}}{72} \times 100,\; 100\right)$.
- **Location Sensitivity (0–100)**:
  - Hospital surroundings: `100` (ordinary municipal waste — **not** clinical/hazardous waste)
  - School: `90`
  - Public Market: `85`
  - Railway Station / Bus Station: `75`
  - Civic (Town Hall) / Commercial (Shopping Complex): `70`
  - Residential Area: `60`
  - Public Park: `50`
- **Priority Categories**:
  - `CRITICAL`: Eligible AND (`fill_level >= 95%` OR `score >= 85`)
  - `HIGH`: Eligible AND `score >= 65`
  - `MEDIUM`: Eligible AND `score < 65`
  - `SKIPPED`: Does not meet collection eligibility rules
- **Deterministic Ranking**: Critical bins first, then descending priority score; ties broken by deferral count (desc), fill level (desc), and bin ID (asc).
- **Negotiation & Rescheduling**: Sends `PROPOSE` to `RouteTruckAgent`, processes `ACCEPT`/`REJECT`, and marks rejected bins as `DEFERRED` so they remain eligible in later cycles.

### PEAS Model
| Component | Specification |
|---|---|
| **Performance** | Appropriate prioritization and urgent-bin coverage |
| **Environment** | Bin observations and collection requests |
| **Actuators** | Collection schedules, `PROPOSE` and `REQUEST` messages |
| **Sensors** | Monitoring messages (`INFORM`/`FAILURE`) and truck responses (`ACCEPT`/`REJECT`/`CONFIRM`) |

---

## 3. Agent 03 — Route Optimization and Truck Agent (`RouteTruckAgent`)

- **Architecture**: Goal-Based Agent.
- **Goal**: Collect prioritized waste using a feasible (capacity-respecting) and efficient route.
- **Volume Calculation**: $\text{Waste Volume} = \text{Bin Capacity} \times \frac{\text{Fill Level}}{100}$.
- **Capacity Constraint**: Default capacity `2500 L`. Proposals are evaluated in priority rank order; a proposal is accepted only if `committed_load + volume <= capacity`.
- **Route Planning**: Nearest Neighbor starting at depot `(0, 0)` with Euclidean distance in simulated kilometres, returning to `(0, 0)` after the last stop. Nearest Neighbor is a fast greedy heuristic and does **not** guarantee a globally optimal route.
- **Collection Execution**: Updates each collected bin (`fill_level = 0`, `odor_risk = 0`, `last_collection_at = now`), records `CollectionRecord`, notifies `BinMonitorAgent` (`INFORM`), and confirms to `SchedulerAgent` (`CONFIRM`).

### PEAS Model
| Component | Specification |
|---|---|
| **Performance** | Collection coverage, route distance, and capacity utilization |
| **Environment** | Simulated city grid, truck, depot, and waste bins |
| **Actuators** | Route recommendations, simulated collection, and status messages |
| **Sensors** | Collection proposals, bin coordinates, and truck capacity |

---

## 4. Shared Knowledge Representation

Implemented in `backend/app/knowledge/domain.py` using Python dataclasses, enumerations, and JSON serialization (not a formal OWL ontology):

- **Core Concepts**: `WasteBin`, `Location`, `WasteType`, `Truck`, `CollectionRequest`, `Priority`, `Route`, `AgentMessage`, `CollectionRecord`.
- **Key Relationships**:
  - `WasteBin` —`locatedAt`→ `Location`
  - `WasteBin` —`contains`→ `WasteType`
  - `CollectionRequest` —`concerns`→ `WasteBin`, —`hasPriority`→ `Priority`
  - `Route` —`visits`→ `WasteBin`, —`assignedTo`→ `Truck`
  - `CollectionRecord` —`records`→ `WasteBin`, —`performedBy`→ `Truck`
  - `AgentMessage` —`carries`→ observation / proposal / response / confirmation

The live JSON representation is exposed via `GET /api/agents` under `knowledge_model`.
