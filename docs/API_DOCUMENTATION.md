# REST API Documentation — EcoCollect

Base URL: `http://localhost:8000`  
Interactive Swagger UI: `http://localhost:8000/docs`

All fixed routes are registered before dynamic `{id}` routes to prevent path conflicts.

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check, database status, bin and simulation run counts |
| `GET` | `/api/dashboard` | Aggregated KPIs, 10 bins, distributions, latest run, recent messages |
| `GET` | `/api/bins` | List all 10 waste bins with live classification and priority preview |
| `GET` | `/api/bins/{id}` | Get a single waste bin by ID (`404` if unknown) |
| `PATCH` | `/api/bins/{id}` | Edit simulated sensor values (`fill_level`, `odor_risk`, `capacity_litres`, `waste_type`, `sensor_status`) |
| `GET` | `/api/agents` | Metadata, PEAS, live state, counters, and shared knowledge vocabulary for all 3 agents |
| `GET` | `/api/agents/messages` | Query persisted FIPA-ACL-inspired messages (`simulation_id`, `sender`, `receiver`, `performative`, `limit`) |
| `GET` | `/api/settings` | Get persisted system settings and truck configuration |
| `PUT` | `/api/settings` | Update truck capacity, collection threshold, odor thresholds, random seed, advance hours |
| `GET` | `/api/simulation/scenarios` | List the 6 predefined academic test scenarios |
| `POST` | `/api/simulation/run` | Execute 1 or more full 12-stage simulation cycles (optional scenario & parameter overrides) |
| `POST` | `/api/simulation/step` | Execute the next single stage of an interactive step-by-step simulation |
| `POST` | `/api/simulation/randomize` | Deterministically randomize waste fill and odor levels using a seed |
| `POST` | `/api/simulation/advance` | Advance simulated clock by N hours, accumulating waste per bin rate |
| `POST` | `/api/simulation/reset` | Restore default synthetic dataset (or load a scenario), optionally clearing history |
| `GET` | `/api/simulation/history` | List past simulation runs ordered newest first |
| `GET` | `/api/simulation/{id}` | Full detail of a simulation run (snapshots, schedule, decisions, route, metrics) |
| `GET` | `/api/simulation/{id}/route` | Route stops, depot, comparison routes (Baseline A & B), and distance metrics |
| `GET` | `/api/simulation/{id}/metrics` | Detailed Proposed vs Baseline A & B evaluation metrics |
| `GET` | `/api/collections` | Persisted collection records (filterable by `simulation_id`, `bin_id`) |
| `GET` | `/api/reports/export` | Export a simulation report as downloadable JSON (`?format=json`) or CSV (`?format=csv`) |

## Error Handling & Status Codes

- `200 OK`: Successful read or mutation.
- `400 Bad Request`: Invalid scenario name.
- `404 Not Found`: Unknown bin ID, unknown simulation ID, or export requested before any completed run.
- `409 Conflict`: Overlapping simulation run attempted while the simulation lock is held, or mutation attempted during an open step-by-step run.
- `422 Unprocessable Entity`: Pydantic validation error (e.g., `fill_level > 100` or negative `odor_risk`).
