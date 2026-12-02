# Software Requirements Specification (SRS)

**Project:** Orovi  
**Version:** 1.0.0  
**Date:** 2026-07-26  
**Status:** Phase 0 — Approved for Planning

---

## 1. Introduction

### 1.1 Purpose

This document specifies the functional and non-functional requirements for Orovi, an AI-powered life operating system that organizes schedules, monitors productivity, enforces focus, and synchronizes across Linux, tablet, iPhone, and extended clients.

### 1.2 Scope

Orovi consists of:

- **Linux Hub** — Primary compute node running local AI, backend services, activity monitoring, and scheduling
- **Supabase Cloud** — Authentication, PostgreSQL database, realtime sync, storage, and role management
- **Flutter Tablet App** — Mission Control dashboard with live updates
- **SwiftUI iPhone App** — Portable companion with Apple Screen Time integration
- **Family Portal** — Flutter mobile app and responsive web portal for family scheduling

### 1.3 Definitions

| Term | Definition |
|------|------------|
| Hub | The Linux laptop running core backend services |
| Focus Mode | AI-triggered distraction reduction session |
| Unlock Request | Student request to earn additional Screen Time allowance |
| Daily Plan | AI-generated schedule for a calendar day |
| Memory | Persistent AI context about goals, habits, and preferences |
| Family Role | Family member with scheduling permissions, no AI access |
| Student Role | Primary user with full system access |

### 1.4 References

- Apple FamilyControls / ManagedSettings / DeviceActivity frameworks
- Supabase Auth, Realtime, Storage, Row Level Security
- Ollama local inference API

---

## 2. Overall Description

### 2.1 Product Perspective

Orovi is a distributed system with the Linux hub as the authoritative local node for AI inference, desktop activity monitoring, and scheduling logic. Supabase provides cloud persistence and cross-device sync. Client applications consume a unified API and WebSocket event stream.

### 2.2 User Classes

| Role | Description | Permissions |
|------|-------------|-------------|
| **Student** | Primary user | Full access except admin functions |
| **Family Member** | Family scheduler | Create/edit family tasks, events, chores; no AI chat, private notes, or AI settings |
| **Admin** | System operator (future) | User management, system configuration |
| **Device** | Registered client | Scoped API access via device tokens |

### 2.3 Operating Environment

| Platform | OS | Minimum |
|----------|-----|---------|
| Hub | Linux (Kubuntu) | Python 3.12+, PostgreSQL client, Ollama |
| Tablet | Android (Lenovo TB-8505F) | Flutter 3.x, API 24+ |
| iPhone | iOS 17+ | SwiftUI, Screen Time entitlements |
| Family Web | Modern browsers | Chrome, Firefox, Safari, Edge (last 2 versions) |

### 2.4 Design Constraints

- AI models run locally via Ollama; model names are never hardcoded
- Offline operation required; sync resumes automatically on reconnect
- Apple Screen Time APIs only — no unsupported workarounds on iOS
- Family members cannot access student AI conversations or private notes
- All timestamps stored in UTC; displayed in user locale timezone

### 2.5 Assumptions

- Student has a dedicated Linux laptop as the always-on hub
- Supabase project is provisioned with appropriate RLS policies
- iPhone Screen Time features require Family Controls entitlement and user authorization
- Family members authenticate via Supabase Auth (email/password or OAuth)

---

## 3. Functional Requirements

### 3.1 Authentication & Authorization

| ID | Requirement | Priority |
|----|-------------|----------|
| AUTH-01 | Users authenticate via Supabase Auth | Must |
| AUTH-02 | System supports roles: student, family, admin | Must |
| AUTH-03 | Row Level Security enforces data access per role | Must |
| AUTH-04 | Devices register with hub and receive scoped tokens | Must |
| AUTH-05 | Sessions refresh automatically; expired sessions require re-login | Must |
| AUTH-06 | Family role cannot read AI conversations (FR-AI-08) | Must |

### 3.2 AI Engine

| ID | Requirement | Priority |
|----|-------------|----------|
| AI-01 | AI inference runs locally via Ollama | Must |
| AI-02 | User can select active model in Settings | Must |
| AI-03 | System discovers available Ollama models at runtime | Must |
| AI-04 | AI generates daily morning schedule | Must |
| AI-05 | AI reorganizes schedule when tasks/events change | Must |
| AI-06 | AI maintains persistent memory (goals, habits, books, deadlines) | Must |
| AI-07 | AI provides proactive suggestions throughout the day | Must |
| AI-08 | AI conversations are private to student role | Must |
| AI-09 | AI estimates task durations for scheduling | Must |
| AI-10 | AI encourages reading consistency | Should |

### 3.3 Daily Planner

| ID | Requirement | Priority |
|----|-------------|----------|
| PLAN-01 | Every morning, AI reviews unfinished work | Must |
| PLAN-02 | AI generates today's schedule with time blocks | Must |
| PLAN-03 | Schedule includes homework, reading, exercise, breaks, free time | Must |
| PLAN-04 | Schedule updates automatically on task/event changes | Must |
| PLAN-05 | User can manually adjust schedule; AI respects overrides | Must |
| PLAN-06 | Schedule syncs to all connected devices in real time | Must |

### 3.4 Calendar

| ID | Requirement | Priority |
|----|-------------|----------|
| CAL-01 | Support event categories: school, sports, homework, appointments, birthdays, family, business, projects | Must |
| CAL-02 | Support recurrence: daily, weekly, monthly | Must |
| CAL-03 | Familys can create and edit family events | Must |
| CAL-04 | AI reorganizes daily schedule when calendar changes | Must |
| CAL-05 | Calendar displays on all client apps | Must |
| CAL-06 | Events support reminders and notifications | Must |

### 3.5 Task Manager

| ID | Requirement | Priority |
|----|-------------|----------|
| TASK-01 | Task types: homework, reading, business, projects, exercise, chores, appointments | Must |
| TASK-02 | Tasks have: priority, deadline, estimated time, progress, subtasks, dependencies, attachments | Must |
| TASK-03 | Tasks support recurring schedules | Must |
| TASK-04 | Familys can create chores and homework tasks | Must |
| TASK-05 | Task completion triggers productivity and focus reward logic | Must |
| TASK-06 | Current task displayed on dashboard | Must |

### 3.6 Reading Tracker

| ID | Requirement | Priority |
|----|-------------|----------|
| READ-01 | Track current book, current page, pages today, streak | Must |
| READ-02 | Initial long-term goal: finish "Atomic Habits" | Must |
| READ-03 | Estimate completion date based on reading pace | Must |
| READ-04 | Store reading history and book notes | Must |
| READ-05 | Maintain future reading list | Must |
| READ-06 | Display reading progress on all dashboards | Must |

### 3.7 Productivity Monitor (Linux)

| ID | Requirement | Priority |
|----|-------------|----------|
| PROD-01 | Track active application and window title | Must |
| PROD-02 | Track keyboard and mouse activity | Must |
| PROD-03 | Track idle time | Must |
| PROD-04 | Track browser usage by domain | Must |
| PROD-05 | Classify sessions: coding, study, reading | Must |
| PROD-06 | Generate daily, weekly, monthly reports | Must |
| PROD-07 | Calculate focus score with trend analysis | Must |
| PROD-08 | Provide AI-generated recommendations | Should |

### 3.8 Focus Mode

| ID | Requirement | Priority |
|----|-------------|----------|
| FOCUS-01 | AI determines when Focus Mode starts | Must |
| FOCUS-02 | Linux: monitor and warn about distracting websites/apps | Must |
| FOCUS-03 | Linux: track focus interruptions | Must |
| FOCUS-04 | iPhone: integrate Screen Time daily limits per app | Must |
| FOCUS-05 | Completing meaningful work unlocks Screen Time portions | Must |
| FOCUS-06 | When daily allowance is zero, restrictions apply until next day | Must |
| FOCUS-07 | Emergency override requires confirmation, reason, and is logged | Must |
| FOCUS-08 | System analyzes override patterns | Should |
| FOCUS-09 | Focus timer displayed on all dashboards | Must |

### 3.9 Dashboard

| ID | Requirement | Priority |
|----|-------------|----------|
| DASH-01 | Display today's schedule, current task, task progress | Must |
| DASH-02 | Display calendar, reading progress, focus timer | Must |
| DASH-03 | Display screen time, statistics, weekly/monthly progress | Must |
| DASH-04 | Display goals and AI suggestions | Must |
| DASH-05 | Live synchronization via WebSocket | Must |
| DASH-06 | Optional weather widget | Could |

### 3.10 Notifications

| ID | Requirement | Priority |
|----|-------------|----------|
| NOTIF-01 | Notify for homework, reading, sports, family tasks, appointments | Must |
| NOTIF-02 | Notify for distractions during focus mode | Must |
| NOTIF-03 | Notify for long work sessions, missed deadlines, milestones | Must |
| NOTIF-04 | Notifications delivered to all registered devices | Must |
| NOTIF-05 | User can configure notification preferences | Should |

### 3.11 Family Portal

| ID | Requirement | Priority |
|----|-------------|----------|
| FAMILY-01 | Familys add chores, homework, appointments, sports, family events | Must |
| FAMILY-02 | Familys set priorities, deadlines, and notes | Must |
| FAMILY-03 | AI automatically updates student schedule from family input | Must |
| FAMILY-04 | Familys cannot read AI conversations | Must |
| FAMILY-05 | Familys cannot access private notes | Must |
| FAMILY-06 | Familys cannot change AI settings | Must |
| FAMILY-07 | Available on Flutter mobile and responsive web | Must |

### 3.12 Synchronization

| ID | Requirement | Priority |
|----|-------------|----------|
| SYNC-01 | Application works fully offline on hub | Must |
| SYNC-02 | SQLite is local source of truth on hub | Must |
| SYNC-03 | Supabase PostgreSQL is cloud source of truth | Must |
| SYNC-04 | Automatic sync when internet returns | Must |
| SYNC-05 | Conflict resolution with last-write-wins for scalar fields, merge for collections | Must |
| SYNC-06 | Realtime updates via Supabase Realtime and hub WebSocket | Must |

---

## 4. Non-Functional Requirements

### 4.1 Performance

| ID | Requirement |
|----|-------------|
| PERF-01 | API response time < 200ms for read operations (p95, hub local) |
| PERF-02 | WebSocket event delivery < 500ms to connected clients |
| PERF-03 | Daily plan generation completes within 60 seconds |
| PERF-04 | Activity monitor sampling interval ≤ 5 seconds |
| PERF-05 | Sync batch completes within 30 seconds for typical daily delta |

### 4.2 Reliability

| ID | Requirement |
|----|-------------|
| REL-01 | Hub services auto-restart on failure (systemd) |
| REL-02 | No data loss on unexpected shutdown (SQLite WAL mode) |
| REL-03 | Sync is idempotent and retry-safe |
| REL-04 | Offline queue persists until successfully synced |

### 4.3 Security

| ID | Requirement |
|----|-------------|
| SEC-01 | All API communication over TLS |
| SEC-02 | Secrets stored in environment variables, never in source |
| SEC-03 | Supabase RLS on all tables |
| SEC-04 | AI conversations encrypted at rest |
| SEC-05 | Family role isolated from private student data |
| SEC-06 | Emergency override logs are append-only |

### 4.4 Maintainability

| ID | Requirement |
|----|-------------|
| MAINT-01 | Clean Architecture with feature-based modules |
| MAINT-02 | Dependency injection throughout backend |
| MAINT-03 | Unit test coverage ≥ 80% for business logic |
| MAINT-04 | Integration tests for API endpoints and sync |
| MAINT-05 | Structured logging with correlation IDs |

### 4.5 Usability

| ID | Requirement |
|----|-------------|
| USE-01 | Dashboard readable at tablet arm's length (≥ 16sp body text) |
| USE-02 | iPhone app follows Apple Human Interface Guidelines |
| USE-03 | Family portal usable on mobile and desktop without horizontal scroll |
| USE-04 | Critical actions achievable in ≤ 3 taps on mobile |

### 4.6 Compatibility

| ID | Requirement |
|----|-------------|
| COMPAT-01 | Hub runs on Kubuntu 22.04+ |
| COMPAT-02 | Tablet targets Android API 24+ (Lenovo TB-8505F) |
| COMPAT-03 | iPhone targets iOS 17+ with Screen Time entitlements |
| COMPAT-04 | Ollama API compatibility with standard `/api/generate` and `/api/chat` |

---

## 5. External Interface Requirements

### 5.1 Hardware Interfaces

- Linux: X11/Wayland for window monitoring
- iPhone: FamilyControls framework for app shields and schedules

### 5.2 Software Interfaces

| System | Interface |
|--------|-----------|
| Ollama | HTTP REST (`/api/tags`, `/api/chat`, `/api/generate`) |
| Supabase | Auth JWT, PostgREST, Realtime channels, Storage buckets |
| Apple Screen Time | FamilyControls, ManagedSettings, DeviceActivity |

### 5.3 Communication Interfaces

- REST API (FastAPI) — port 8000 (configurable)
- WebSocket — port 8001 (configurable)
- Supabase Realtime — WebSocket to Supabase project

---

## 6. Data Requirements

See [Database Schema](./03-database-schema.md) and [ER Diagrams](./04-er-diagrams.md).

Key data domains:

- Users, roles, family relationships
- Tasks, subtasks, dependencies, attachments
- Calendar events with recurrence rules
- Daily plans and schedule blocks
- Reading books, sessions, notes
- Focus sessions, screen time policies, unlock requests, overrides
- Productivity snapshots and reports
- AI conversations, memory entries
- Notifications and device registrations
- Sync metadata (version vectors, timestamps)

---

## 7. Acceptance Criteria Summary

Phase 0 acceptance: all design documents complete and consistent.

System acceptance (final): all Must-priority requirements implemented, tested, and documented across all platforms with successful end-to-end sync, AI daily planning, focus mode, and family portal isolation verified.
