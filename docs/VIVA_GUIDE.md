# Viva Preparation Guide & 5-Minute Live Demo Plan — EcoCollect

## 1. Expected Viva Questions & Concise Technical Answers

1. **What is an intelligent agent?**  
   An autonomous software entity that perceives its environment through sensors, reasons about those percepts according to its design (rules, utility, or goals), and acts upon the environment through actuators to achieve its objectives.

2. **What is a multi-agent system (MAS)?**  
   A system composed of multiple autonomous agents that interact, communicate, and cooperate (or negotiate) within a shared environment to solve a problem that is modularly distributed beyond a single monolithic program.

3. **Why are three agents used in EcoCollect?**  
   Separation of concerns mirrors real municipal operations and demonstrates three distinct agent architectures from the EEI6320 syllabus: **monitoring** (Simple Reflex), **prioritization/scheduling** (Utility-Based), and **capacity-constrained routing/execution** (Goal-Based).

4. **What makes EcoCollect intelligent?**  
   Instead of blindly visiting all bins on a static schedule, EcoCollect dynamically evaluates sensor thresholds and odor hygiene rules, computes multi-criteria utility scores, negotiates feasibility under capacity limits, defers overflow to future cycles, and optimizes visiting order with Nearest Neighbor.

5. **What is a Simple Reflex Agent?**  
   An agent that selects actions based solely on the *current* percept using condition–action (`IF–THEN`) rules without maintaining an internal history model. `BinMonitorAgent` exemplifies this.

6. **What is a Utility-Based Agent?**  
   An agent that evaluates states or candidates with a numerical utility function to resolve trade-offs between competing goals (e.g., high fill vs sensitive hospital location vs high odor vs waiting time). `SchedulerAgent` uses a normalized weighted utility formula.

7. **What is a Goal-Based Agent?**  
   An agent that chooses actions based on explicit goal achievement and constraint satisfaction. `RouteTruckAgent` tests capacity feasibility against its goal of collecting prioritized waste without exceeding 2500 L and plans a feasible route from and back to the depot.

8. **What is PEAS?**  
   A framework for specifying an agent's task environment: **P**erformance measure, **E**nvironment, **A**ctuators, and **S**ensors. Every EcoCollect agent has an explicit PEAS specification documented and displayed in the UI.

9. **How do agents communicate?**  
   Through `MessageBus` (`backend/app/communication/message_bus.py`), which routes structured messages to each agent's own inbox, validates registered senders/recipients, blocks duplicate processing, and persists every message to SQLite.

10. **What is FIPA-ACL-inspired communication?**  
    Messages carry explicit communicative acts (performatives): `INFORM`, `PROPOSE`, `ACCEPT`, `REJECT`, `REQUEST`, `CONFIRM`, and `FAILURE`, plus `conversation_id` and `in_reply_to` correlation fields.

11. **How is priority calculated?**  
    $\text{Priority Score} = 0.55 \times \text{Fill} + 0.20 \times \text{Location Sensitivity} + 0.15 \times \text{Odor Risk} + 0.10 \times \text{Waiting Time Score}$, where $\text{Waiting Time Score} = \min((\text{Hours} / 72) \times 100, 100)$. Critical bins (fill ≥ 95% or score ≥ 85) rank first, then descending score.

12. **How does Nearest Neighbor work?**  
    Starting at depot `(0, 0)`, it repeatedly picks the closest unvisited accepted bin using Euclidean distance until all accepted bins are visited, then returns to `(0, 0)`. It is an $O(n^2)$ greedy heuristic and does **not** guarantee a globally optimal TSP route.

13. **How are truck capacity constraints handled?**  
    `RouteTruckAgent` computes $\text{Volume} = \text{Capacity} \times \text{Fill} / 100$ for each `PROPOSE` in priority rank order. If `committed_load + volume <= truck_capacity`, it sends `ACCEPT`; otherwise it sends `REJECT` with the exact remaining capacity reason.

14. **What happens when all bins are empty / below threshold?**  
    `BinMonitorAgent` marks all bins `collection_required = false`. `SchedulerAgent` sends zero proposals. `RouteTruckAgent` stays at the depot (`0.0 km`, `0 stops`), saving 100% distance vs Baseline A. Zero-denominator metrics safely report `N/A`.

15. **What happens when truck capacity is insufficient?**  
    Lower-ranked proposals that exceed remaining capacity receive `REJECT`. `SchedulerAgent` marks them `DEFERRED`, increments `deferral_count`, and reconsiders them in the next simulation cycle (with deferral count as a tie-breaker).

16. **What is the difference between conventional and intelligent collection?**  
    Conventional collection (Baseline A) visits all 10 bins in fixed ID order regardless of fill level (making unnecessary stops and extra depot trips if capacity is exceeded). Intelligent collection selects only eligible bins by urgency and orders them via Nearest Neighbor.

17. **How was the system evaluated?**  
    Fairly against two baselines on identical starting states and Euclidean distances: **Baseline A** (all bins, fixed order, capacity-aware depot returns) and **Baseline B** (exact same selected bins, fixed order, isolating the routing benefit). Both distance savings and urgent-bin coverage are reported together.

18. **What are the limitations?**  
    Synthetic 10-bin dataset; 2-D Euclidean coordinates rather than real roads/traffic; greedy Nearest Neighbor heuristic (not guaranteed globally optimal); single truck per cycle; hospital bins represent ordinary municipal waste (not clinical waste); Python dataclass knowledge model rather than formal OWL.

---

## 2. Five-Minute Live Demonstration Plan

- **0:00 – 0:45 (Overview & Architecture)**: Open `Overview`, point out the 10 synthetic bins and 8 KPIs. Click **Run Simulation** to show live execution (6 bins collected, 26.07 km, 55.09% distance saved vs Baseline A).
- **0:45 – 1:45 (Agents & Communication)**: Open `Intelligent Agents` to show the 3 architectures, PEAS boxes, and message counts. Open `Agent Communication` to expand real `INFORM → PROPOSE → ACCEPT → REQUEST → CONFIRM` JSON messages.
- **1:45 – 2:45 (Priority Reasoning & Route Map)**: Open `Collection Schedule`, expand **Explain** on `BIN-002` and `BIN-001` to show the utility formula breakdown. Open `Route Optimization`, toggle the Baseline A overlay, and click **Replay Truck Route**.
- **2:45 – 4:00 (Edge Cases in Simulation Lab)**: Open `Simulation Lab`, run **Limited truck capacity (800 L)** to show real `REJECT` messages and `DEFERRED` bins, then run a second cycle to show deferred bins being collected. Optionally edit a bin in `Smart Bins` to `FAULTY` or high odor.
- **4:00 – 5:00 (Analytics, Persistence & Tests)**: Open `Performance Analytics` to discuss Proposed vs Baseline A & B honestly (distance + coverage), show `Collection History` JSON/CSV export, and mention the 26 passing automated tests (23 backend + 3 frontend).
