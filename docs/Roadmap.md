# Roadmap

## North Star — The future of life management

Orovi is not a collection of tasks, notes, calendars, and integrations. It is a **personal operating system** that turns the signals of a person's life into one honest next action while keeping the person in control.

The product loop is:

```text
Capture → Understand → Reality check → Act → Learn
```

Every feature must strengthen at least one part of this loop. Integrations are valuable only when they improve a decision Orovi can make; AI must explain its recommendations; and private/local processing remains the default. The product should feel calm, useful, and human—not like a control panel full of settings.

### Product bar for every milestone

- **Useful in under a minute:** a new user reaches one meaningful next action quickly.
- **One screen, one decision:** mobile surfaces show the essential context first and defer detail.
- **Grounded, not theatrical:** no recommendation claims data or certainty Orovi does not have.
- **User-controlled:** every connected source has visible permissions, a clear disconnect path, and export/delete controls.
- **Adaptive over time:** the system learns preferences and patterns transparently, with editable and removable memory.

## Phase 0 — Architecture & Planning ✅

- [x] Software Requirements Specification
- [x] System architecture
- [x] Database schema
- [x] ER diagrams
- [x] API specification
- [x] Folder structure
- [x] UI wireframes
- [x] Sync architecture
- [x] Authentication flow
- [x] Security model

## Phase 1 — Foundation & Linux Hub Core 🚧

**Goal:** A working Linux hub with local auth, tasks, health, and the repository split between Supabase (primary) and SQLite (cache/queue).

- [x] Python project structure (`pyproject.toml`, `src/`)
- [x] Settings, logging, and environment configuration
- [x] SQLAlchemy ORM models for all Phase 0 tables
- [x] Database engine and session management
- [x] Alembic setup
- [x] Dependency injection container
- [x] `TableStore` interface and `LocalTableStore` implementation
- [x] `SupabaseTableStore` adapter
- [x] JWT verification for Supabase and hub-issued tokens
- [x] FastAPI app, health, auth, and tasks endpoints
- [x] Integration tests for health and tasks
- [ ] Dockerfile and Docker Compose
- [ ] CI workflow
- [ ] Systemd service template
- [ ] Final documentation and handoff

## Phase 2 — Synchronization Engine

- Implement sync engine and outbox processor
- Conflict resolution
- Cache rebuild from Supabase
- Realtime integration

## Phase 3 — AI & Daily Planning

**Goal:** Make Reality Check the dependable daily entry point into Orovi's personal operating system.

- [x] Ollama integration
- [ ] Reality Check from tasks, journal, and calendar
- [ ] One recommended next action with a clear reason
- [ ] Morning and evening planning modes
- [ ] Task breakdown and subtask generation
- [ ] Conversation memory with visible, editable controls
- [ ] Local/cloud AI choice with an unavoidable data disclosure

## Phase 4 — Connected Life Signals

**Goal:** Connect only the sources that make Reality Check materially smarter.

- [ ] Apple Health / Apple Watch consented import
- [ ] Calendar availability and conflict awareness
- [ ] Notion and Todoist migration paths
- [ ] Signal provenance: show which sources informed each recommendation
- [ ] Connection health, permissions, disconnect, export, and delete controls

## Phase 5 — Focus & Screen Time

- Focus session tracking
- Screen-time policies
- Unlock requests and emergency overrides
- Activity monitoring

## Phase 6 — Tablet & iPhone Clients

- Flutter tablet dashboard
- SwiftUI iPhone companion
- Parent portal

## Phase 7 — Polish & Release

- End-to-end testing
- Security audit
- Performance optimization
- Deployment packaging
