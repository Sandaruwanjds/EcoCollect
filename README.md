# EcoCollect — Intelligent Multi-Agent Waste Management and Collection System

**EcoCollect** is an academic multi-agent system prototype developed for **EEI6320 / EES6320 – Intelligent Systems and Agent Technology (Project 5)** at **The Open University of Sri Lanka**.

It demonstrates three autonomous software agents cooperating through a FIPA-ACL-inspired structured message bus to monitor waste bin fill levels, prioritize urgent collection requests, and plan capacity-aware collection routes on a simulated urban dataset.

> **Synthetic Dataset Notice:** All waste bins, sensor readings, coordinates, and collection events are synthetic and simulated for academic demonstration. No real IoT hardware, personal data, or paid external services are used.

## Key Features

- **Three Cooperating Intelligent Agents**
  1. `BinMonitorAgent` (*Simple Reflex Agent*) — validates simulated sensor data, classifies fill levels (`NORMAL`, `MODERATE`, `HIGH`, `CRITICAL`), detects collection eligibility (fill > 75% or fill ≥ 50% with odor risk ≥ 80%), raises alerts, and sends `INFORM` / `FAILURE` messages.
  2. `SchedulerAgent` (*Utility-Based Agent*) — calculates normalized weighted priority scores (`0.55×Fill + 0.20×LocationSensitivity + 0.15×Odor + 0.10×WaitingTime`), ranks critical bins first with deterministic tie-breaking, sends `PROPOSE` messages, and reschedules deferred bins.
  3. `RouteTruckAgent` (*Goal-Based Agent*) — enforces truck capacity constraints (default 2500 L), replies with `ACCEPT` or `REJECT`, plans a Nearest Neighbor route from and back to the depot `(0, 0)`, simulates waste collection, resets bin states, and sends `INFORM` / `CONFIRM` updates.
- **Structured Message Bus**: Independent agent inboxes, FIPA-ACL-inspired performatives (`INFORM`, `REQUEST`, `PROPOSE`, `ACCEPT`, `REJECT`, `CONFIRM`, `FAILURE`), recipient validation, duplicate-message prevention, and full SQLite persistence.
- **12-Stage Simulation Engine**: Full-run, step-by-step execution, deterministic randomization, time-advancement waste accumulation, 6 predefined test scenarios, and concurrency locking.
- **Fair Performance Analytics**: Compares the proposed multi-agent system against **Baseline A** (conventional fixed-schedule visiting all bins with capacity-aware depot returns) and **Baseline B** (same selected bins in fixed ID order).
- **Interactive React Dashboard**: 11 functional views including an interactive SVG simulated city map with animated truck replay, live sensor editing, communication console, and JSON/CSV report export.

## Technology Stack

- **Backend**: Python 3.12, FastAPI, Uvicorn, SQLAlchemy 2, Pydantic v2, SQLite
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, Framer Motion
- **Testing & CI**: Pytest, FastAPI TestClient, Vitest, React Testing Library, GitHub Actions

## Quick Start (Windows PowerShell)

### Automated Setup & Launch

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
```

### Manual Startup

**Backend:**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```powershell
cd frontend
npm install
npm run dev
```

- **Dashboard**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **Swagger Docs**: http://localhost:8000/docs

## Running Tests

```powershell
# Backend (23 tests)
cd backend
.\.venv\Scripts\python.exe -m pytest -v

# Frontend (3 component tests + TypeScript & Vite build)
cd frontend
npm test
npm run build
```

## Documentation

- [Software Requirements Specification](docs/SRS.md)
- [System Architecture & Diagrams](docs/ARCHITECTURE.md)
- [Agent Design, PEAS & Knowledge Model](docs/AGENT_DESIGN.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [Test Report & Measured Results](docs/TEST_REPORT.md)
- [User Guide](docs/USER_GUIDE.md)
- [Viva Preparation & 5-Minute Demo Plan](docs/VIVA_GUIDE.md)
