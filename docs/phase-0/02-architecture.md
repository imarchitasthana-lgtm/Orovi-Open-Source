# System Architecture

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

---

## 1. Architecture Overview

Orovi follows a **hub-and-spoke** topology with offline-first design. The Linux hub is the authoritative node for AI inference, desktop activity monitoring, and local scheduling. Supabase provides cloud persistence, authentication, and cross-device realtime sync.

```mermaid
flowchart TB
    subgraph clients [Client Applications]
        Tablet[Flutter Tablet Dashboard]
        iPhone[SwiftUI iPhone App]
        FamilyMobile[Flutter Family App]
        FamilyWeb[Family Web Portal]
    end

    subgraph hub [Linux Hub - Kubuntu]
        API[FastAPI REST Server]
        WS[WebSocket Server]
        Scheduler[Scheduler Service]
        ActivityMon[Activity Monitor]
        FocusLinux[Focus Mode - Linux]
        AIEngine[AI Engine]
        Ollama[Ollama]
        SyncEngine[Sync Engine]
        SQLite[(SQLite Local DB)]
        NotifSvc[Notification Service]
        Analytics[Analytics Engine]
    end

    subgraph cloud [Supabase Cloud]
        SupaAuth[Auth]
        SupaPG[(PostgreSQL)]
        SupaRT[Realtime]
        SupaStorage[Storage]
    end

    Tablet --> API
    Tablet --> WS
    iPhone --> API
    iPhone --> WS
    FamilyMobile --> SupaAuth
    FamilyWeb --> SupaAuth
    FamilyMobile --> SupaPG
    FamilyWeb --> SupaPG

    API --> SQLite
    WS --> SQLite
    Scheduler --> SQLite
    ActivityMon --> SQLite
    FocusLinux --> SQLite
    AIEngine --> Ollama
    AIEngine --> SQLite
    Analytics --> SQLite
    NotifSvc --> WS

    SyncEngine --> SQLite
    SyncEngine --> SupaPG
    SyncEngine --> SupaRT

    SupaAuth --> SupaPG
    clients -.-> SupaRT
```

---

## 2. Architectural Principles

| Principle | Application |
|-----------|-------------|
| **Clean Architecture** | Domain logic independent of frameworks; adapters for DB, API, AI |
| **SOLID** | Single-responsibility services; interface-based repositories |
| **Dependency Injection** | FastAPI `Depends()`, Flutter `get_it`, Swift `@EnvironmentObject` + protocols |
| **Repository Pattern** | All data access through repository interfaces |
| **Offline-First** | SQLite writes first; sync queue pushes to Supabase |
| **Event-Driven** | Domain events trigger schedule recalculation, notifications, sync |
| **Feature Modules** | Code organized by feature, not layer |

---

## 3. Layer Architecture (Linux Hub)

```mermaid
flowchart TB
    subgraph presentation [Presentation Layer]
        REST[REST Controllers]
        WSS[WebSocket Handlers]
        CLI[CLI Commands]
    end

    subgraph application [Application Layer]
        UseCases[Use Cases / Services]
        DTOs[DTOs / Schemas]
        Events[Domain Event Bus]
    end

    subgraph domain [Domain Layer]
        Entities[Entities]
        ValueObjects[Value Objects]
        DomainServices[Domain Services]
        RepoInterfaces[Repository Interfaces]
    end

    subgraph infrastructure [Infrastructure Layer]
        SQLiteRepo[SQLite Repositories]
        SupaRepo[Supabase Repositories]
        OllamaClient[Ollama Client]
        X11Monitor[X11/Wayland Monitor]
        SystemdJobs[Systemd Timers]
    end

    REST --> UseCases
    WSS --> UseCases
    UseCases --> DomainServices
    UseCases --> RepoInterfaces
    DomainServices --> Entities
    RepoInterfaces --> SQLiteRepo
    RepoInterfaces --> SupaRepo
    UseCases --> OllamaClient
    UseCases --> X11Monitor
```

### 3.1 Domain Modules

| Module | Responsibility |
|--------|----------------|
| `auth` | User sessions, device registration, token validation |
| `tasks` | Task CRUD, subtasks, dependencies, progress |
| `calendar` | Events, recurrence, reminders |
| `planner` | Daily plan generation, schedule blocks, reorganization |
| `reading` | Books, sessions, streaks, notes |
| `focus` | Focus sessions, distractions, screen time policies |
| `productivity` | Activity snapshots, reports, focus score |
| `ai` | Chat, memory, model management, proactive suggestions |
| `notifications` | Notification creation, delivery, preferences |
| `sync` | Outbox, conflict resolution, version vectors |
| `analytics` | Aggregations, trends, recommendations |

---

## 4. Component Specifications

### 4.1 FastAPI Backend

- **Framework:** FastAPI 0.115+ with Pydantic v2
- **Server:** Uvicorn with Gunicorn in production
- **Auth middleware:** Validates Supabase JWT; maps claims to roles
- **Routes:** Versioned under `/api/v1/`
- **Error handling:** RFC 7807 Problem Details
- **Logging:** Structured JSON via `structlog`

### 4.2 WebSocket Server

- Separate ASGI mount or dedicated router on `/ws/v1/`
- Channels: `dashboard`, `notifications`, `focus`, `schedule`
- Authentication via JWT in connection query param or first message
- Heartbeat every 30 seconds; reconnect with exponential backoff on clients

### 4.3 AI Engine

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant AIEngine
    participant Memory
    participant Ollama
    participant Planner

    Client->>API: POST /ai/chat
    API->>AIEngine: Process message
    AIEngine->>Memory: Load relevant context
    AIEngine->>Ollama: Chat completion
    Ollama-->>AIEngine: Response
    AIEngine->>Memory: Update if needed
    AIEngine-->>API: Response + actions
    API-->>Client: Chat response

    Note over AIEngine,Planner: Proactive trigger
    Scheduler->>AIEngine: Morning plan request
    AIEngine->>Memory: Load goals, tasks, habits
    AIEngine->>Ollama: Generate schedule
    AIEngine->>Planner: Persist daily plan
    Planner->>WS: Broadcast schedule update
```

**Model management:**
- `OllamaClient.list_models()` at startup and on settings change
- Active model stored in `settings` table; never hardcoded
- Fallback chain configurable: if primary unavailable, use next in list

### 4.4 Scheduler Service

- **Implementation:** APScheduler with persistent job store in SQLite
- **Jobs:**
  - `06:00` — Generate daily plan (timezone-aware)
  - Every 5 min — Check upcoming reminders
  - Every 1 min — Evaluate focus mode triggers
  - Hourly — Sync health check
  - `23:59` — Daily productivity report aggregation
  - Weekly/monthly report generation on configured days

### 4.5 Activity Monitor (Linux)

- Polls active window every 5 seconds via `python-xlib` (X11) or `pywayland` (Wayland)
- Tracks keyboard/mouse idle via `pynput`
- Browser URL extraction via configurable extension or process heuristics
- Session classifier uses app name + window title patterns (configurable rules)
- Writes snapshots to `activity_snapshots` table; aggregates hourly

### 4.6 Focus Mode — Linux

- Maintains allowlist/blocklist of apps and domains (user + AI configurable)
- On distraction detected during active focus session:
  1. Log interruption
  2. Send notification warning
  3. Emit WebSocket event
  4. Optionally trigger AI re-engagement message
- Does not forcibly kill processes (user safety); warns and tracks

### 4.7 Focus Mode — iPhone

- Uses **FamilyControls** for authorization
- **ManagedSettings** for app shields and time limits
- **DeviceActivity** for monitoring usage against schedules
- Unlock flow:
  1. Student completes qualifying task (verified via API)
  2. Hub grants unlock minutes to policy
  3. iPhone app applies updated allowance via ManagedSettings
  4. When allowance exhausted, shields re-apply
- Emergency override: local confirmation UI → reason → API log → temporary unlock with expiry

### 4.8 Sync Engine

See [Synchronization Architecture](./08-sync-architecture.md).

Summary:
- Outbox pattern: all writes go to SQLite first with `sync_status = pending`
- Background worker pushes pending rows to Supabase
- Supabase Realtime pulls remote changes
- Conflict resolution per entity type

### 4.9 Notification Service

- Creates notification records in DB
- Pushes via WebSocket to connected clients
- Tablet/iPhone use platform push (FCM/APNs) when backgrounded — Phase 8+
- Linux hub shows desktop notifications via `notify-send`

---

## 5. Client Architecture

### 5.1 Flutter Tablet Dashboard

```
lib/
├── core/           # DI, routing, theme, network
├── features/
│   ├── dashboard/
│   ├── schedule/
│   ├── calendar/
│   ├── reading/
│   ├── ai_chat/
│   ├── statistics/
│   ├── notifications/
│   ├── focus_timer/
│   └── settings/
└── shared/         # Widgets, models, repositories
```

- **State management:** Riverpod
- **Architecture:** MVVM (View → ViewModel → Repository)
- **Networking:** Dio for REST, `web_socket_channel` for live updates
- **Local cache:** Drift (SQLite) for offline dashboard read

### 5.2 SwiftUI iPhone App

```
Orovi/
├── App/
├── Core/           # Networking, DI, Keychain
├── Features/
│   ├── Schedule/
│   ├── AIChat/
│   ├── Calendar/
│   ├── Reading/
│   ├── Tasks/
│   ├── Focus/
│   ├── ScreenTime/
│   └── Productivity/
└── Shared/
```

- **Architecture:** MVVM with `@Observable` view models
- **Screen Time:** Dedicated `ScreenTimeManager` wrapping FamilyControls
- **Networking:** URLSession + async/await
- **Local cache:** SwiftData for offline reads

### 5.3 Family Portal

**Flutter Mobile + Flutter Web** sharing a common Dart package:

```
packages/
├── family_core/    # Shared logic, models, repositories
apps/
├── family_mobile/
└── family_web/
```

- Connects directly to Supabase (Auth + PostgREST) for family-scoped operations
- Does not connect to hub WebSocket (not needed for family workflows)
- RLS ensures family members only see/modify permitted data

---

## 6. Deployment Architecture

### 6.1 Linux Hub

```mermaid
flowchart LR
    subgraph systemd [Systemd Services]
        orovi-api[orovi-api.service]
        orovi-ws[orovi-ws.service]
        orovi-worker[orovi-worker.service]
        orovi-monitor[orovi-monitor.service]
        ollama[ollama.service]
    end

    orovi-api --> SQLite
    orovi-ws --> SQLite
    orovi-worker --> SQLite
    orovi-worker --> Supabase
    orovi-monitor --> SQLite
    orovi-api --> ollama
    orovi-worker --> ollama
```

- All services run as dedicated `orovi` user
- Configuration via `/etc/orovi/config.yaml` + environment variables
- Logs to journald; optional file rotation

### 6.2 Supabase

- Managed Supabase project (production)
- Local Supabase CLI stack for development
- Storage buckets: `attachments`, `avatars`
- Edge functions (future): webhook processing

### 6.3 Client Distribution

| Client | Distribution |
|--------|-------------|
| Tablet | APK sideload / internal track |
| iPhone | TestFlight → App Store |
| Family Mobile | Play Store / App Store |
| Family Web | Static hosting (Supabase/Vercel) |

---

## 7. Data Flow Diagrams

### 7.1 Family Adds Chore

```mermaid
sequenceDiagram
    participant Family
    participant Supabase
    participant Realtime
    participant SyncEngine
    participant Hub
    participant AI
    participant Tablet

    Family->>Supabase: INSERT task (chore)
    Supabase->>Realtime: postgres_changes
    Realtime->>SyncEngine: New task event
    SyncEngine->>Hub: Upsert to SQLite
    Hub->>AI: Task changed → reorganize
    AI->>Hub: Updated daily plan
    Hub->>Tablet: WebSocket schedule update
```

### 7.2 Focus Session with Screen Time Unlock

```mermaid
sequenceDiagram
    participant Student
    participant iPhone
    participant Hub
    participant ScreenTime

    Student->>Hub: Complete homework task
    Hub->>Hub: Evaluate unlock policy
    Hub-->>iPhone: Push unlock grant (15 min Instagram)
    iPhone->>ScreenTime: Update ManagedSettings allowance
    Student->>iPhone: Open Instagram
    ScreenTime->>ScreenTime: Track usage against grant
    ScreenTime-->>iPhone: Allowance exhausted
    iPhone->>ScreenTime: Re-apply shield
```

---

## 8. Technology Stack Summary

| Layer | Technology |
|-------|------------|
| Hub Backend | Python 3.12, FastAPI, SQLAlchemy 2, Alembic |
| Hub Local DB | SQLite (WAL mode) |
| Cloud DB | Supabase PostgreSQL 15 |
| Local AI | Ollama |
| Auth | Supabase Auth (JWT) |
| Realtime | Supabase Realtime + Hub WebSocket |
| Storage | Supabase Storage |
| Tablet | Flutter 3.x, Riverpod, Drift, Dio |
| iPhone | Swift 5.9+, SwiftUI, SwiftData, FamilyControls |
| Parent | Flutter (mobile + web), supabase_flutter |
| Testing | pytest, httpx, flutter_test, XCTest |
| CI | GitHub Actions |
| Containers | Docker Compose for dev; systemd for prod hub |

---

## 9. Scalability & Future Considerations

- Hub is single-user; no horizontal scaling needed initially
- Supabase handles multi-device sync for one family unit
- AI memory can migrate to vector store (pgvector) in future phase
- Multi-student household: extend RLS with `household_id` (schema ready)
- Optional cloud AI fallback behind feature flag (not in v1)

---

## 10. Architecture Decision Records (Summary)

| ADR | Decision | Rationale |
|-----|----------|-----------|
| ADR-001 | Linux hub as AI + monitoring authority | Only platform with Ollama and desktop access |
| ADR-002 | SQLite + Supabase dual-store | Offline-first with cloud backup |
| ADR-003 | Outbox sync pattern | Reliable, retry-safe, idempotent |
| ADR-004 | Ollama over cloud AI | Privacy, cost, offline capability |
| ADR-005 | Family members via Supabase direct | Simpler; RLS enforces boundaries |
| ADR-006 | Separate WebSocket server mount | Isolate long-lived connections from REST |
| ADR-007 | Apple Screen Time APIs only on iOS | App Store compliance, no workarounds |
| ADR-008 | Monorepo | Shared contracts, unified CI, single versioning |
