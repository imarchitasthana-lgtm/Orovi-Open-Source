# Implementation Roadmap

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26

---

## 1. Overview

Development proceeds in 12 phases. Each phase:

- Compiles and runs successfully
- Passes all tests for implemented features
- Is documented in `docs/phase-N/`
- Does not break previous functionality
- Ends with a demo-able milestone

Estimated total duration: 6–9 months (single developer) or 3–5 months (team).

---

## 2. Phase Summary

| Phase | Name | Duration | Key Deliverable |
|-------|------|----------|-----------------|
| 0 | Architecture & Planning | 1 week | Design documents (this phase) |
| 1 | Foundation & Hub Core | 2–3 weeks | Running FastAPI + SQLite + Auth |
| 2 | Sync Engine | 2 weeks | Offline-first Supabase sync |
| 3 | Task & Calendar | 2 weeks | Full task/calendar CRUD |
| 4 | AI Engine & Daily Planner | 3 weeks | Ollama integration + morning plans |
| 5 | Flutter Tablet Dashboard | 3 weeks | Live dashboard on Lenovo tablet |
| 6 | Focus Mode & Screen Time | 3 weeks | Linux focus + iPhone Screen Time |
| 7 | Productivity Monitor | 2 weeks | Activity tracking + reports |
| 8 | Reading Tracker | 1–2 weeks | Atomic Habits tracking |
| 9 | Family Portal | 2–3 weeks | Flutter mobile + web portal |
| 10 | SwiftUI iPhone App | 3 weeks | Full companion app |
| 11 | Polish & Release Prep | 2–3 weeks | Tests, docs, deployment |

---

## 3. Phase 0 — Architecture & Planning ✅

**Status:** Complete

**Deliverables:**
- [x] Software Requirements Specification
- [x] System Architecture
- [x] Database Schema
- [x] ER Diagrams
- [x] API Specification
- [x] Folder Structure
- [x] UI Wireframes
- [x] Synchronization Architecture
- [x] Authentication Flow
- [x] Security Model
- [x] Implementation Roadmap

**Exit criteria:** All documents reviewed and approved by stakeholder.

---

## 4. Phase 1 — Foundation & Hub Core

**Duration:** 2–3 weeks

**Goal:** Running FastAPI backend with SQLite, authentication, and basic CRUD.

### Tasks

1. Initialize `hub/` Python project (pyproject.toml, structlog, pydantic-settings)
2. SQLAlchemy models for all tables (mirrored from schema doc)
3. Alembic migrations for SQLite
4. Supabase project setup + initial migration
5. FastAPI app with health, auth/me, device-register endpoints
6. JWT validation middleware (Supabase JWKS)
7. Dependency injection container
8. Repository pattern for profiles, tasks (basic)
9. Docker Compose for local dev (Supabase CLI)
10. CI pipeline (pytest, lint, type check)
11. systemd service files (template)

### Tests

- Unit: JWT validation, settings loading, repository CRUD
- Integration: Health endpoint, auth flow, device registration

### Demo

```bash
curl http://localhost:8000/api/v1/health
# → {"status": "healthy", "version": "1.0.0"}
```

---

## 5. Phase 2 — Sync Engine

**Duration:** 2 weeks

**Goal:** Reliable offline-first synchronization between SQLite and Supabase.

### Tasks

1. Implement sync_outbox and sync_cursors tables
2. Sync worker service (push/pull/reconcile)
3. Supabase Realtime listener
4. Conflict resolution per entity type
5. Sync status API endpoints
6. Background worker systemd service
7. Idempotent upsert logic
8. Sync monitoring and alerting

### Tests

- Offline create → reconnect → verify in Supabase
- Family write in Supabase → verify pulled to SQLite
- Simultaneous edit conflict resolution
- 500-item backlog sync performance

### Demo

Create task offline → reconnect → task appears in Supabase dashboard.

---

## 6. Phase 3 — Task & Calendar Management

**Duration:** 2 weeks

**Goal:** Complete task and calendar CRUD with family permissions.

### Tasks

1. Task service: CRUD, subtasks, dependencies, attachments
2. Calendar service: events, recurrence, reminders
3. All task/calendar API endpoints
4. Supabase RLS policies for family role
5. Family isolation tests (AI endpoints blocked)
6. File upload to Supabase Storage (attachments)
7. WebSocket events for task/calendar changes
8. Notification service (create on deadline, completion)

### Tests

- Full task lifecycle (create → progress → complete)
- Recurring event generation
- Family creates chore → student sees it
- Parent blocked from AI endpoints (403)
- RLS policy verification

### Demo

Family adds homework via Supabase → student sees task on hub API within 10s.

---

## 7. Phase 4 — AI Engine & Daily Planner

**Duration:** 3 weeks

**Goal:** Local AI via Ollama with morning schedule generation.

### Tasks

1. Ollama client (list models, chat, generate)
2. Model registry (runtime discovery, no hardcoded names)
3. AI settings CRUD (model selection, temperature, plan time)
4. AI memory service (store/recall context)
5. AI chat endpoint (with conversation history)
6. AI conversation encryption at rest
7. Daily planner service (generate, regenerate, manual adjust)
8. Morning plan scheduler job (APScheduler)
9. Schedule reorganization on task/event changes
10. AI proactive suggestions endpoint
11. Streaming chat response (SSE)

### Tests

- Model discovery and switching
- Daily plan generation with mock Ollama
- Schedule reorganization on task completion
- AI memory persistence and recall
- Parent cannot access AI endpoints or settings

### Demo

Trigger morning plan → AI generates schedule with tasks, reading, breaks → displayed via API.

---

## 8. Phase 5 — Flutter Tablet Dashboard

**Duration:** 3 weeks

**Goal:** Mission Control dashboard on Lenovo TB-8505F with live updates.

### Tasks

1. Initialize Flutter project (`apps/tablet/`)
2. Shared package (`packages/orovi_core/`) with API models
3. Riverpod DI, Dio HTTP client, WebSocket client
4. Authentication flow (Supabase + hub registration)
5. Dashboard screen (all cards from wireframe)
6. Schedule view with timeline
7. Calendar view
8. AI chat screen with streaming
9. Statistics screen
10. Focus timer widget
11. Notifications list
12. Settings (model selection, hub URL)
13. Drift local cache for offline reads
14. Landscape-optimized layout

### Tests

- Widget tests for dashboard cards
- Integration test: login → dashboard load
- WebSocket update reflected in UI

### Demo

Tablet dashboard showing live schedule, updating in real time when task completed on hub.

---

## 9. Phase 6 — Focus Mode & Screen Time

**Duration:** 3 weeks

**Goal:** Distraction monitoring on Linux and Screen Time integration on iPhone.

### Tasks

**Linux:**
1. Activity monitor service (window tracking, idle detection)
2. Focus session management (start, pause, end)
3. Distraction detector (blocklist matching)
4. Interruption logging
5. Desktop notifications for distractions

**iPhone (initial — full app in Phase 10):**
6. ScreenTimeManager (FamilyControls authorization)
7. ManagedSettings app shields
8. Screen time policy sync from hub
9. Unlock request flow (task completion → grant minutes)
10. Emergency override flow (reason → log → temporary unlock)
11. Override analytics

### Tests

- Focus session lifecycle
- Distraction detected during focus → interruption logged
- Task completion → unlock grant calculated correctly
- Emergency override logged and expires
- Override append-only (no delete)

### Demo

Start focus on hub → open blocked website → warning notification. Complete homework → iPhone grants 15 min Instagram.

---

## 10. Phase 7 — Productivity Monitor

**Duration:** 2 weeks

**Goal:** Desktop activity tracking with reports and focus score.

### Tasks

1. Activity snapshot collection (5s polling)
2. Session classifier (coding, study, reading)
3. Browser domain tracking
4. Hourly/daily aggregation jobs
5. Focus score calculation
6. Daily/weekly/monthly report generation
7. Productivity API endpoints
8. Trend analysis and recommendations (AI-assisted)
9. Dashboard integration (stats cards)

### Tests

- Activity snapshot recording
- Session classification accuracy
- Focus score calculation with known inputs
- Report generation for date ranges

### Demo

Work for 2 hours → daily report shows app breakdown, focus score, and AI recommendation.

---

## 11. Phase 8 — Reading Tracker

**Duration:** 1–2 weeks

**Goal:** Complete reading tracking with Atomic Habits as initial book.

### Tasks

1. Book CRUD (active book management)
2. Reading session logging
3. Streak calculation
4. Completion date estimation
5. Book notes (private)
6. Future reading list
7. Reading API endpoints
8. AI reading encouragement (proactive suggestions)
9. Dashboard reading card integration
10. Seed Atomic Habits as default active book

### Tests

- Log reading session → page/streak updated
- Streak break and recovery
- Completion estimate accuracy
- Private notes inaccessible to parent

### Demo

Log 15 pages → streak increments → dashboard shows progress toward Atomic Habits completion.

---

## 12. Phase 9 — Family Portal

**Duration:** 2–3 weeks

**Goal:** Flutter mobile and responsive web portal for parents.

### Tasks

1. Shared package (`packages/family_core/`)
2. Parent mobile app (Flutter)
3. Parent web app (Flutter web, responsive)
4. Supabase Auth integration
5. Task creation forms (chore, homework, etc.)
6. Calendar event creation
7. Priority and deadline setting
8. Task list with status view
9. Family calendar view
10. Household invite flow
11. RLS verification (no AI access)

### Tests

- Family creates chore → appears in Supabase → syncs to hub
- Parent cannot query ai_conversations (RLS deny)
- Responsive layout at 375px and 1440px widths
- Invite flow creates parent profile correctly

### Demo

Family adds soccer practice on phone → student's tablet schedule updates automatically.

---

## 13. Phase 10 — SwiftUI iPhone App

**Duration:** 3 weeks

**Goal:** Full native iPhone companion app.

### Tasks

1. Xcode project setup with Screen Time entitlements
2. Authentication (Supabase + hub)
3. Home/Today screen
4. Schedule and calendar views
5. Task list with completion
6. AI chat
7. Reading tracker
8. Focus session view
9. Screen Time dashboard (from Phase 6)
10. Productivity summary
11. Notifications
12. Settings
13. SwiftData offline cache
14. WebSocket live updates

### Tests

- XCTest for view models
- UI tests for critical flows (login, complete task, override)
- Screen Time integration test on device

### Demo

Full day managed from iPhone: view schedule, complete task, earn screen time, chat with AI.

---

## 14. Phase 11 — Polish & Release Prep

**Duration:** 2–3 weeks

**Goal:** Production-ready release across all platforms.

### Tasks

1. End-to-end integration tests (all platforms)
2. Performance optimization (API p95 < 200ms)
3. Error handling polish (user-friendly messages)
4. Accessibility audit (WCAG 2.1 AA)
5. Security checklist completion
6. Documentation (user guide, admin guide, API docs)
7. Deployment scripts (hub install, Supabase prod)
8. App Store / Play Store preparation
9. Privacy policy and terms of service
10. Load testing (sync backlog, concurrent WebSocket)
11. Bug bash and fix sprint

### Tests

- Full E2E: parent adds task → AI replans → tablet shows update → student completes → iPhone unlocks screen time
- Security penetration test
- 24-hour stability test (hub services)

### Demo

Commercial-quality demo of complete daily workflow across all devices.

---

## 15. Dependency Graph

```mermaid
flowchart TD
    P0[Phase 0: Planning] --> P1[Phase 1: Hub Core]
    P1 --> P2[Phase 2: Sync]
    P1 --> P3[Phase 3: Tasks/Calendar]
    P2 --> P3
    P3 --> P4[Phase 4: AI/Planner]
    P4 --> P5[Phase 5: Tablet]
    P3 --> P6[Phase 6: Focus]
    P4 --> P6
    P1 --> P7[Phase 7: Productivity]
    P3 --> P8[Phase 8: Reading]
    P2 --> P9[Phase 9: Family Portal]
    P3 --> P9
    P5 --> P10[Phase 10: iPhone]
    P6 --> P10
    P8 --> P10
    P5 --> P11[Phase 11: Release]
    P9 --> P11
    P10 --> P11
    P7 --> P11
```

---

## 16. Risk Register

| Risk | Impact | Mitigation | Phase |
|------|--------|------------|-------|
| Apple Screen Time entitlement denied | High | Apply early; fallback to manual tracking UI | 6 |
| Ollama model too slow for planning | Medium | Configurable model; fallback chain; cache plans | 4 |
| Sync conflicts in production | Medium | Comprehensive conflict tests; logging | 2 |
| Lenovo tablet performance | Low | Optimize Flutter rebuilds; cache aggressively | 5 |
| Scope creep | High | Strict phase boundaries; defer to post-v1 | All |
| Single developer bandwidth | High | Prioritize hub → tablet → parent → iPhone | All |

---

## 17. Post-v1 Roadmap (Future)

| Feature | Priority |
|---------|----------|
| OAuth (Apple/Google sign in) | High |
| Multi-student household | High |
| Weather widget | Low |
| Vector memory (pgvector) | Medium |
| Cloud AI fallback | Low |
| Data export / GDPR deletion | Medium |
| Admin dashboard | Medium |
| Push notifications (FCM/APNs) | High |
| Voice AI interaction | Low |
| Wearable companion (Apple Watch) | Low |

---

## 18. Success Metrics

| Metric | Target |
|--------|--------|
| Hub API uptime | 99.5% |
| Sync latency (parent → student) | < 10 seconds |
| Daily plan generation time | < 60 seconds |
| Test coverage (business logic) | ≥ 80% |
| Focus score accuracy | Validated against manual tracking |
| Family isolation | 0 AI data leaks in security tests |
| App crash rate | < 0.1% sessions |

---

## 19. Getting Started (Phase 1)

Upon approval of Phase 0:

```bash
cd ~/Projects/orovi
git checkout -b phase-1-hub-core

# Phase 1 first commands:
mkdir -p hub/src/orovi
cd hub && python -m venv .venv && source .venv/bin/activate
pip install fastapi uvicorn sqlalchemy alembic pydantic-settings structlog httpx pytest

# Supabase local dev:
cd ../supabase && supabase init && supabase start
```

Phase 1 begins with hub scaffolding per [Folder Structure](./06-folder-structure.md).
