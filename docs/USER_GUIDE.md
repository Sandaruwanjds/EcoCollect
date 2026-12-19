# User Guide — EcoCollect Dashboard

## 1. Starting the Application

On Windows PowerShell:

```powershell
.\scripts\setup.ps1   # First time only
.\scripts\start.ps1   # Launches Backend (:8000) and Frontend (:5173)
```

Open **http://localhost:5173** in your browser. Swagger API docs are available at **http://localhost:8000/docs**.

## 2. Navigating the 11 Dashboard Views

1. **Overview**: Displays 8 real-time KPI cards, waste fill-level chart, condition & priority distributions, a mini route map, recent agent messages, and a one-click **Run Simulation** button.
2. **Smart Bins**: Inspect all 10 simulated bins, search/filter/sort, and click **Edit Sensor** on any card to modify fill level, odor risk, or toggle `ONLINE` / `FAULTY` sensor status.
3. **Intelligent Agents**: Inspect the 3 autonomous agents, their architecture (Simple Reflex, Utility-Based, Goal-Based), PEAS model, message counts, latest real decisions, and the 12-stage pipeline diagram.
4. **Collection Schedule**: View ranked collection candidates, priority classes, statuses (`COLLECTED`, `DEFERRED`, `SKIPPED`, `SENSOR_FAULT`), and expand **Explain** on any row to see the exact weighted formula breakdown.
5. **Route Optimization**: Explore the interactive SVG simulated city map with zoom/pan, **Replay Truck Route** animation, stop-by-stop leg table, and toggleable Baseline A / B route overlays.
6. **Agent Communication**: Filter actual persisted FIPA-ACL-inspired messages by simulation run, sender, or performative, view the protocol sequence flow, and expand full JSON payloads.
7. **Simulation Lab**: Run multi-cycle simulations, step stage-by-stage through all 12 stages, deterministically randomize waste levels with a seed, advance simulated time, reset the environment, or run any of the 6 predefined academic scenarios.
8. **Performance Analytics**: Compare Proposed vs Baseline A and Baseline B across distance, stops, volume, urgent coverage, unnecessary stops, truck utilization, and distance per litre.
9. **Collection History**: Inspect past simulation runs, view collection records, and download reports in **JSON** or **CSV** format.
10. **Settings**: Persist custom truck capacity, collection threshold, odor thresholds, random seed, and time-advance increment in SQLite.
11. **About**: Course details, agent summary, and explicit scope & limitations.
