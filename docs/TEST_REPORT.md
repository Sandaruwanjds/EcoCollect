# Test Report & Measured Simulation Results — EcoCollect

## 1. Automated Test Execution Summary

All tests were executed locally after implementation. No unexecuted tests are reported.

| Suite | Runner | Passed | Failed | Duration |
|---|---|---:|---:|---:|
| Backend unit, bus, API & E2E tests | `pytest -v` (Python 3.12) | **23** | **0** | 0.75 s |
| Frontend component tests | `vitest run` (Node 26) | **3** | **0** | 3.65 s |
| Frontend TypeScript + Vite build | `tsc && vite build` | **Pass** | **0** | 16.57 s |
| Live Vite → FastAPI proxy verification | HTTP `/api/health`, `/api/simulation/run`, `/api/simulation/reset` | **Pass** | **0** | < 1 s |

### Covered Test Areas
- Fill-level classification boundaries (`0`, `49.9`, `50.0`, `75.0`, `75.1`, `94.9`, `95.0`, `100.0`)
- Sensor data validation (out-of-range fill, negative values, `FAULTY` sensor status)
- Odor-based eligibility (`fill >= 50%` AND `odor >= 80%`) and boundary negatives
- Utility priority score calculation and 72-hour waiting time cap
- Critical-first ranking and deterministic tie-breaking
- Message bus delivery, duplicate message blocking, invalid sender/recipient/self-send/simulation-id rejection
- Truck capacity acceptance and rejection, deferred bin rescheduling and reconsideration in subsequent cycles
- Nearest Neighbor Euclidean route distance, depot start & return, empty route handling, duplicate stop prevention
- Baseline A (capacity-aware multi-trip fixed schedule), Baseline B (same bins, fixed order), and zero-denominator protection
- REST API validation (`400`, `404`, `422`), step-by-step 12-stage execution, deterministic randomization, time advancement, reset, SQLite persistence, and JSON/CSV report export
- React UI component rendering (logo, badges, interactive SVG `CityMap`, `AboutPage`)

---

## 2. Measured Simulation Results Across All 6 Predefined Scenarios

Every value below was measured directly by running the implemented simulation engine on the synthetic 10-bin dataset.

| Scenario | Eligible | Collected | Deferred | Volume (L) | Truck Util (%) | Proposed Dist (km) | Baseline A Dist (km) | Dist Saved vs A (%) | Baseline B Dist (km) | Dist Saved vs B (%) | Urgent Coverage (%) | Messages |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **1. Normal mixed** | 6 | 6 | 0 | 1561.2 | 62.45% | 26.070 | 58.053 | **55.09%** | 29.587 | **11.89%** | 100.0% | 36 |
| **2. All below threshold** | 0 | 0 | 0 | 0.0 | 0.00% | 0.000 | 58.053 | **100.00%** | 0.000 | N/A | N/A | 12 |
| **3. All critical (2500 L)** | 10 | 9 | 1 | 2456.4 | 98.26% | 40.338 | 65.042 | **37.98%** | 53.519 | **24.63%** | 90.0% | 50 |
| **4. Limited capacity (800 L)** | 6 | 3 | 3 | 751.2 | 93.90% | 20.040 | 80.071 | **74.97%** | 20.040 | 0.00% | 50.0% | 30 |
| **5. High odor risk** | 7 | 7 | 0 | 1148.4 | 45.94% | 28.749 | 58.053 | **50.48%** | 41.844 | **31.29%** | 100.0% | 40 |
| **6. Dynamic accum. (Cycle 4)** | 1 | 1 | 0 | 199.68 | 7.99% | 7.211 | 58.053 | **87.58%** | 7.211 | 0.00% | 100.0% | 16 |

### Key Analytical Observations
1. **Default Mixed Scenario**: EcoCollect collects all 6 urgent/eligible bins (`BIN-001`, `BIN-009`, `BIN-004`, `BIN-008`, `BIN-006`, `BIN-002`) with **100% urgent coverage**, avoiding 4 unnecessary stops and reducing route distance by **55.09%** compared to Baseline A (`58.053 km → 26.070 km`) and by **11.89%** compared to Baseline B (`29.587 km → 26.070 km`) on the exact same 6 bins.
2. **Capacity Trade-off Transparency**: In Scenario 4 (*Limited Capacity*, 800 L), the single-trip proposed truck achieves 93.90% utilization and saves 74.97% distance vs Baseline A, but covers **50.0%** of urgent bins in Cycle 1 (3 collected, 3 deferred for Cycle 2), whereas Baseline A makes multiple depot trips to empty all 10 bins. Reporting coverage alongside distance savings ensures a fair evaluation.
3. **Odor-Rule Effectiveness**: In Scenario 5 (*High Odor Risk*), bins with moderate fill (52–70%) but high odor (≥80%) are still detected and collected, achieving 100% urgent coverage and 31.29% pure routing savings over Baseline B.
