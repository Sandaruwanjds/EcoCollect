# System Architecture — EcoCollect

## 1. Layered Architecture

EcoCollect follows a clean five-layer architecture separating presentation, API routing, simulation coordination, autonomous agent reasoning, and persistence.

```mermaid
flowchart LR
    UI["React + TypeScript Dashboard<br/>(11 Interactive Pages, SVG Map)"]
    API["FastAPI REST API<br/>(Pydantic Validation, CORS, Swagger)"]
    SIM["Simulation Engine<br/>(12-Stage Coordinator & Lock)"]
    MAS["Multi-Agent System<br/>(3 Agents + FIPA-ACL Message Bus)"]
    DB["SQLite Database<br/>(SQLAlchemy ORM, 7 Tables)"]

    UI <-->|HTTP / JSON| API
    API <--> SIM
    SIM <--> MAS
    SIM <--> DB
    API <--> DB
```

## 2. Multi-Agent Cooperation Architecture

```mermaid
flowchart TD
    ENV["Simulated Environment<br/>(10 Waste Bins, Truck, Clock)"]
    BUS["Structured Message Bus<br/>(Validation, Inboxes, SQLite Log)"]
    A1["Agent 01: BinMonitorAgent<br/>(Simple Reflex)"]
    A2["Agent 02: SchedulerAgent<br/>(Utility-Based)"]
    A3["Agent 03: RouteTruckAgent<br/>(Goal-Based)"]

    ENV -->|Percepts| A1
    A1 <-->|INFORM / FAILURE| BUS
    A2 <-->|PROPOSE / REQUEST / ACCEPT / REJECT / CONFIRM| BUS
    A3 <-->|ACCEPT / REJECT / INFORM / CONFIRM| BUS
    A3 -->|Simulate Collection & Update Bins| ENV
```

## 3. Agent Communication Sequence

```mermaid
sequenceDiagram
    participant M as BinMonitorAgent
    participant B as MessageBus
    participant S as SchedulerAgent
    participant T as RouteTruckAgent

    M->>B: INFORM (bin observations) / FAILURE (faulty sensor)
    B->>S: Deliver to SchedulerAgent inbox
    S->>S: Calculate utility scores & rank candidates
    S->>B: PROPOSE (ranked eligible bins)
    B->>T: Deliver to RouteTruckAgent inbox
    T->>T: Evaluate proposals in rank order vs truck capacity
    T->>B: ACCEPT (feasible) or REJECT (exceeds capacity)
    B->>S: Deliver ACCEPT / REJECT responses
    S->>S: Reschedule rejected bins as DEFERRED
    S->>B: REQUEST (execute_collection for accepted bins)
    B->>T: Deliver execution request
    T->>T: Plan Nearest Neighbor route & simulate collection
    T->>B: INFORM (bin_collected -> BinMonitorAgent)
    T->>B: CONFIRM (bin_collected & route_completed -> SchedulerAgent)
    B->>M: Deliver collection INFORM (clear alerts)
    B->>S: Deliver collection CONFIRM
```

## 4. Simulation Engine 12-Stage Activity Flow

```mermaid
flowchart TD
    S1["1. Initialize Environment & Agents"] --> S2["2. Capture Initial Snapshot"]
    S2 --> S3["3. Monitor Waste Bins"]
    S3 --> S4["4. Deliver Monitoring Messages"]
    S4 --> S5["5. Calculate Priorities & Rank"]
    S5 --> S6["6. Generate Collection Proposals"]
    S6 --> S7["7. Negotiate (ACCEPT / REJECT)"]
    S7 --> S8["8. Optimize Route (Nearest Neighbor)"]
    S8 --> S9["9. Simulate Waste Collection"]
    S9 --> S10["10. Persist to SQLite Transaction"]
    S10 --> S11["11. Compute Baseline A & B Metrics"]
    S11 --> S12["12. Finalize & Display Results"]
```

## 5. UML Class Diagram (Core Agents & Messaging)

```mermaid
classDiagram
    class BaseAgent {
        +str name
        +str architecture
        +deque inbox
        +set processed_ids
        +attach(bus)
        +receive(message)
        +send_message(receiver, performative, content)
        +process_messages()
        +run()*
    }
    class BinMonitorAgent {
        +perceive()
        +validate_sensor_data(percept)
        +classify_bin(percept)
        +detect_collection_need(percept)
        +run()
    }
    class SchedulerAgent {
        +calculate_priority(obs)
        +classify_priority(fill, score, eligible)
        +rank_candidates(requests)
        +create_collection_schedule()
        +send_proposal(req)
        +handle_response(msg)
        +reschedule_collection(req, reason)
        +run()
    }
    class RouteTruckAgent {
        +check_capacity(volume)
        +accept_collection(proposal, volume, reason)
        +reject_collection(proposal, volume, reason)
        +calculate_distance(a, b)
        +optimize_route(bin_ids)
        +simulate_collection()
        +send_collection_result(record, info)
        +run()
    }
    class MessageBus {
        +register(agent)
        +send(message)
        +deliver_all()
        +mark_processed(message_id, agent_name)
    }
    class AgentMessage {
        +str message_id
        +str simulation_id
        +str sender
        +str receiver
        +Performative performative
        +str conversation_id
        +dict content
    }

    BaseAgent <|-- BinMonitorAgent
    BaseAgent <|-- SchedulerAgent
    BaseAgent <|-- RouteTruckAgent
    MessageBus o-- AgentMessage
    BaseAgent --> MessageBus
```

## 6. Database Entity-Relationship Diagram

```mermaid
erDiagram
    WASTE_BINS ||--o{ COLLECTION_RECORDS : "recorded in"
    WASTE_BINS ||--o{ ROUTE_STOPS : "visited at"
    TRUCKS ||--o{ SIMULATION_RUNS : "assigned to"
    TRUCKS ||--o{ COLLECTION_RECORDS : "collected by"
    SIMULATION_RUNS ||--o{ AGENT_MESSAGES : "logs"
    SIMULATION_RUNS ||--o{ COLLECTION_RECORDS : "produces"
    SIMULATION_RUNS ||--o{ ROUTE_STOPS : "contains"

    WASTE_BINS {
        string id PK
        string location_name
        string location_type
        float location_sensitivity
        float x
        float y
        string waste_type
        float capacity_litres
        float fill_level
        float odor_risk
        datetime last_collection_at
        string sensor_status
        string collection_status
    }
    TRUCKS {
        string id PK
        string name
        float capacity_litres
        float depot_x
        float depot_y
        string status
        float last_load_litres
    }
    SIMULATION_RUNS {
        string id PK
        string status
        string mode
        int cycle_index
        string truck_id FK
        datetime simulated_time
        float total_distance
        float collected_volume
        int collected_bins
        int deferred_bins
        float truck_utilization
    }
    AGENT_MESSAGES {
        string message_id PK
        string simulation_run_id FK
        int sequence
        string sender
        string receiver
        string performative
        string conversation_id
        string in_reply_to
        json content
        bool delivered
        bool processed
    }
    COLLECTION_RECORDS {
        int id PK
        string simulation_run_id FK
        string bin_id FK
        string truck_id FK
        int stop_sequence
        float collected_volume
        float fill_level_before
        float priority_score
    }
    ROUTE_STOPS {
        int id PK
        string simulation_run_id FK
        int sequence
        string stop_type
        string bin_id FK
        float x
        float y
        float leg_distance
        float cumulative_distance
        float cumulative_load
    }
    SYSTEM_SETTINGS {
        string key PK
        json value
        string description
    }
```

## 7. Route Planning Workflow

```mermaid
flowchart TD
    A["Start at Depot (0, 0)"] --> B{"Any unvisited<br/>accepted bins?"}
    B -- Yes --> C["Compute Euclidean distance from current<br/>position to every unvisited accepted bin"]
    C --> D["Select nearest bin<br/>(tie-break by Bin ID ascending)"]
    D --> E["Append stop, update current position<br/>and cumulative distance / load"]
    E --> B
    B -- No --> F["Return to Depot (0, 0)<br/>and add return leg distance"]
    F --> G["Output Complete Route"]
```
