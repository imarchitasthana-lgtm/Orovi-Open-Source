# Orovi Documentation

This directory contains the living documentation for **Project Orovi**. It is written to be read without prior context: every file explains its own purpose and links to the others.

## Quick Links

| Document | Purpose |
|----------|---------|
| [Architecture.md](Architecture.md) | Hub-and-spoke system architecture and design principles |
| [Setup.md](Setup.md) | How to build, run, and test the project |
| [Database.md](Database.md) | Supabase (primary) and SQLite (cache/queue) storage model |
| [AI.md](AI.md) | Local-only AI policy and Ollama integration |
| [Sync.md](Sync.md) | Offline-first sync strategy |
| [API.md](API.md) | REST and WebSocket API overview |
| [Roadmap.md](Roadmap.md) | Current phase and upcoming milestones |
| [Development_Log.md](Development_Log.md) | Chronological record of completed features |
| [Decisions.md](Decisions.md) | Architecture Decision Records (ADRs) |
| [agent-ops.md](agent-ops.md) | Agent guardrails, memory, and cost rules |
| [agent-jobs/README.md](agent-jobs/README.md) | Hermes night-shift dispatcher: how jobs are queued, claimed, and verified |
| [agent-jobs/ANXIETY-PROTOCOL.md](agent-jobs/ANXIETY-PROTOCOL.md) | The contract every agent follows before, during, and after a job |
| [support.md](support.md) | Customer support: tickets, inbox, diagnostics contract |

## Status

**Current Phase:** Phase 1 — Foundation & Linux Hub Core  
**Last Updated:** 2026-07-27

The Linux hub now runs a FastAPI backend with Supabase JWT authentication, a repository layer that treats Supabase PostgreSQL as the primary store and SQLite as a local cache/offline queue, and a SQLAlchemy model set covering all Phase 0 tables. Tests pass locally.

## Contributing

- Follow the existing folder structure and naming conventions.
- All data access must go through repository interfaces.
- Keep documentation synchronized with code changes.
- Never commit secrets or local databases.
