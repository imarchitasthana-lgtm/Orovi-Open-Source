# Orovi — Frontend Documentation

The frontend is a tablet-first Next.js 15 web app (`web/`) that ships to the Lenovo TB-8505F as a PWA and serves the Family Portal web surface in a browser. The backend hub (`hub/`) is unchanged — its FastAPI surface and Pydantic DTOs are the contract this app speaks to.

This document set is the source of truth for the frontend. Every decision, primitive, and boundary is recorded here; the code references back to it.

| Document | Purpose |
| --- | --- |
| [01-design-bible.md](./01-design-bible.md) | The non-negotiable design rules. Tokens, typography, motion, accessibility, empty / error / loading patterns. |
| [02-architecture.md](./02-architecture.md) | App Router topology, providers, query model, auth, request-id logistics, performance budget. |
| [03-folder-structure.md](./03-folder-structure.md) | Why each folder exists; what lives where; conventions for new files. |
| [04-components.md](./04-components.md) | The 30+ design-system primitives with their variants, props, and a11y notes. |
| [05-backend-feedback.md](./05-backend-feedback.md) | Open questions / blockers for the hub team. Living document — updated whenever a contract gap surfaces. |
| [06-changelog.md](./06-changelog.md) | What shipped, in what phase. Each entry lists the files touched and the validation evidence. |
| [07-decisions.md](./07-decisions.md) | ADR-style records for every architectural decision that locked in. |
| [08-phase-1.4-report.md](./08-phase-1.4-report.md) | Phase 1.4 completion report — infrastructure, shell, global experience. |
| [09-phase-1.6-report.md](./09-phase-1.6-report.md) | Final Foundation Certification Report — production gate and score. |
| [10-phase-2.1-report.md](./10-phase-2.1-report.md) | Phase 2.1 completion report — Mission Control Dashboard architecture and UX. |
| [11-phase-2.2-report.md](./11-phase-2.2-report.md) | Phase 2.2 completion report — Mission Control refinement and optimization. |
| [12-phase-2.3-report.md](./12-phase-2.3-report.md) | Phase 2.3 completion report — Mission Control final certification and production gate. |
| [13-phase-3.1-report.md](./13-phase-3.1-report.md) | Phase 3.1 completion report — Productivity Workspace (Tasks, Projects, Goals). |
| [14-phase-4.1-report.md](./14-phase-4.1-report.md) | Phase 4.1 completion report — Journal Workspace (Architecture, Notebook Experience & Foundation). |
| [15-phase-4.2-report.md](./15-phase-4.2-report.md) | Phase 4.2 completion report — Journal Editor, Writing Experience & Autosave Integration. |
| [16-phase-4.3-report.md](./16-phase-4.3-report.md) | Phase 4.3 completion report — Journal Intelligence, Search, Calendar, History & Knowledge Navigation. |
| [17-phase-4.4-report.md](./17-phase-4.4-report.md) | Phase 4.4 completion report — Journal Final Certification, Stress Testing & Production Gate. |
| [18-phase-5.1-report.md](./18-phase-5.1-report.md) | Phase 5.1 completion report — AI Chat Workspace — Architecture, Conversations & Core Experience. |
| [19-phase-5.2-report.md](./19-phase-5.2-report.md) | Phase 5.2 completion report — AI Chat Experience Refinement, Streaming UX & Context Awareness. |
| [20-phase-5.3-report.md](./20-phase-5.3-report.md) | Phase 5.3 completion report — AI Chat Productivity, Multi-Conversation Workflows & Power User Experience. |
| [21-phase-5.4-report.md](./21-phase-5.4-report.md) | Phase 5.4 completion report — AI Chat Final Certification, Stress Testing & Production Gate. |
| [22-phase-6.1-report.md](./22-phase-6.1-report.md) | Phase 6.1 completion report — Reading Library (Knowledge Management, Book Collection & Reading Dashboard). |
| [23-phase-6.2-report.md](./23-phase-6.2-report.md) | Phase 6.2 completion report — Reading Experience, Reader Workspace & Knowledge Capture. |
| [24-phase-7.1-report.md](./24-phase-7.1-report.md) | Phase 7.1 completion report — Statistics & Insights (Personal Analytics Dashboard Foundation). |
| [25-phase-7.2-report.md](./25-phase-7.2-report.md) | Phase 7.2 completion report — Statistics Deep Dive, Trend Analysis & Personal Insights Experience. |
| [26-phase-7.3-report.md](./26-phase-7.3-report.md) | Phase 7.3 certification report — Statistics Final Certification, Performance Validation & Production Gate. |
| [27-phase-8.1-report.md](./27-phase-8.1-report.md) | Phase 8.1 report — Settings, Preferences & Personalization Architecture. |
| [28-phase-8.2-report.md](./28-phase-8.2-report.md) | Phase 8.2 report — Personalization, Preferences, Connected Services & User Experience Refinement. |
| [29-phase-9.1-report.md](./29-phase-9.1-report.md) | Phase 9.1 report — Global Search, Command Palette & Universal Navigation. |
| [30-phase-9.2-report.md](./30-phase-9.2-report.md) | Phase 9.2 report — Global Search Intelligence, Command System & Navigation Refinement. |
| [31-phase-9.3-report.md](./31-phase-9.3-report.md) | Phase 9.3 report — Universal Search Certification, Command System Finalization & Production Gate. |
| [32-phase-10.1-report.md](./32-phase-10.1-report.md) | Phase 10.1 report — Application Polish, Micro-Interactions, Performance & Production Hardening. |
| [33-phase-10.2-report.md](./33-phase-10.2-report.md) | Phase 10.2 report — Progressive Web App, Offline Experience, Device Integration & Installation. |
| [34-phase-10.3-rc1-report.md](./34-phase-10.3-rc1-report.md) | Phase 10.3 report — Final Frontend Certification, Release Candidate & Version 1.0 Launch. |
| [35-phase-trust-privacy-report.md](./35-phase-trust-privacy-report.md) | Trust, Privacy, Transparency & Legal Foundation completion report. |
| [36-phase-data-ownership-report.md](./36-phase-data-ownership-report.md) | User-Owned Data Architecture & Data Ownership Center completion report. |

## How to read this set

If you are onboarding, start with `02-architecture.md`, then `01-design-bible.md`, then `04-components.md`. If you are shipping a feature, read the bible first — every primitive listed in `04` is governed by it.

## Lifecycle policy

Every permanent decision lands in this set **before** code is merged. That means:

- A new primitive → new entry in `04`.
- A new env variable, route, or boundary → new entry in `02` and `03`.
- A new stable error code or contract change → new entry in `05` (with the breaking / non-breaking call).
- A new phase ship → new entry in `06`.

Stale documentation is technical debt; treat omissions as bugs.
