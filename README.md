# Project Orovi

A personal growth workspace connecting life areas, goals, weekly outcomes, daily actions, evidence, and review. Tasks, calendar planning, journaling, and optional cloud AI support that user-controlled workflow.

## Status

**Personal Growth OS beta release candidate** — goals, weekly planning, Today, evidence, review, task workflows, journaling, and optional cloud AI.

See [release verification](docs/product/release-2026-10-13.md) for tested behavior and hosted release requirements, and [product improvements and promotion](docs/research/growth-and-promotion-2026-10-13.md) for the proposed next experiments. A pushed release branch is not a verified production deployment.

The Linux hub now runs a FastAPI backend with local JWT verification, a repository layer that uses Supabase PostgreSQL as the primary store and SQLite as a local cache/offline queue, and task CRUD endpoints. Automated tests cover account isolation, signup confirmation, planner actions, and persistent waitlist submissions. A live Supabase signup still needs a running Auth service.

See [`docs/`](docs/) for the full project documentation.

## Architecture Overview

```text
┌──────────────┐     ┌─────────────────────────────┐     ┌─────────────────┐
│   Clients    │────▶│       Linux Hub             │────▶│    Supabase     │
│  Tablet      │     │  FastAPI • Cloud AI • SQLite  │     │  Auth • Postgres│
│  iPhone      │     │  Scheduler • Sync Engine    │     │  Realtime       │
│  Browser UI  │     │                             │     │                 │
└──────────────┘     └─────────────────────────────┘     └─────────────────┘
```

- **Linux Hub:** FastAPI, cloud AI adapter, SQLite (cache/queue), Python services.
- **Supabase:** Primary persistent store, auth, realtime, storage.
- **AI:** Cloud AI through a backend provider adapter; prompts and allowed context are sent to the configured provider.
- **Sync:** Offline-first with a sync outbox and cursors.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Backend | Python 3.12+, FastAPI, SQLAlchemy, Pydantic |
| AI | Configured cloud provider (OpenAI-compatible API) |
| Primary Storage | Supabase PostgreSQL |
| Local Cache | SQLite |
| Auth | Supabase Auth + local JWT verification |
| Testing | pytest, pytest-asyncio |
| Linting/Type | ruff, mypy |

## Quick Start

1. **Clone the repository and enter the hub:**
   ```bash
   cd hub
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -e ".[dev]"
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your Supabase and cloud AI settings.
   ```

3. **Run tests:**
   ```bash
   pytest
   ```

4. **Run the server:**
   ```bash
   uvicorn orovi.main:app --reload
   ```

See [docs/Setup.md](docs/Setup.md) for detailed instructions.

## Project Structure

```
hub/
├── src/orovi/
│   ├── config/                  # Settings and logging
│   ├── infrastructure/
│   │   ├── database/            # SQLAlchemy models and engine
│   │   ├── security/            # JWT verification
│   │   └── storage/             # TableStore implementations
│   ├── application/
│   │   ├── dto/                 # Pydantic DTOs
│   │   └── services/            # Application services
│   ├── presentation/
│   │   └── api/                 # FastAPI routers
│   └── di/                      # Dependency injection container
└── tests/                       # Integration tests
```

```
desktop/                       # Tauri v2 shell (the installable app)
├── src-tauri/src/
│   ├── db.rs                  # per-user data dir + SQLite location
│   └── runtime.rs             # hub env contract (DATABASE_URL etc.)
└── index.html                 # first-run bootstrapper UI
```

## Documentation

- [Architecture](docs/Architecture.md)
- [Setup](docs/Setup.md)
- [Database](docs/Database.md)
- [AI Policy](docs/AI.md)
- [Sync Architecture](docs/Sync.md)
- [API Overview](docs/API.md)
- [Roadmap](docs/Roadmap.md)
- [Development Log](docs/Development_Log.md)
- [Decisions](docs/Decisions.md)

## Development Principles

- Clean Architecture, SOLID, Dependency Injection, Repository Pattern
- Offline-first with automatic sync
- Cloud AI with backend-only credentials and user-controlled memory
- Production quality — no placeholders, no skipped features, no TODO comments in shipped code
- Documentation is part of the production codebase

## Local setup

Use the official Supabase CLI from `hub/` (`supabase start`), install the backend with
`uv sync --frozen --extra dev`, migrate with `uv run alembic upgrade head`, then start the hub and
web app. Exact environment variables, SQLite-only setup, and verification commands are in
[the open-source setup guide](docs/OPEN_SOURCE_SETUP.md).

Orovi is beta software. Automated checks cover core workflows, persistence, privacy operations,
and account isolation. Optional OAuth, calendar, AI, and hosted integrations require separate
credentials and are not implied to be production-ready.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities privately as described in
[SECURITY.md](SECURITY.md).

## License

Orovi is released under the [MIT License](LICENSE). Third-party components retain their notices,
including `web/vendor/braces/LICENSE`.

## Proposed improvements for our target users

For discussion, rather than approved features or delivery promises. The strongest initial audience is busy students, independent creators, and people managing their own work who want a manageable day with less switching between tools.

| Priority | Proposal | Why it helps | First useful version |
| --- | --- | --- | --- |
| 1 | A first useful day in five minutes | New users need to understand Orovi through a small win. | Guide them through capturing one task, choosing a next step, and writing a reflection; let them skip every step. |
| 2 | Capture anywhere, review in one inbox | Ideas and obligations arrive while people are doing other things. | Mobile-friendly text and link capture, a keyboard shortcut, and explicit review before creating tasks or events. |
| 3 | Calendar-aware planning and easy replanning | A task list needs to fit the time someone actually has. | Show free time, estimated effort, and conflicts; let users approve a revised plan when the day changes. |
| 4 | A short weekly review | People need to see what worked and decide what comes next. | Use saved tasks and reflections to highlight progress, unfinished work, and one next-week priority. |
| 5 | A real personal reading library | The existing reading prototype should become useful account data. | Persist books and reading sessions; remove demo data from personal views and support accurate progress. |
| 6 | Gentle routines with flexible recovery | Missing a day should not make the product feel punitive. | Optional reminders, flexible weekly goals, and simple restart actions without invented streaks or pressure. |
| 7 | Clear AI choices and usage limits | Cloud assistance needs understandable controls and sustainable costs. | Explain what context is sent, offer an explicit review before writes, and show the remaining allowance and unavailable states. |

Start with reliable signup, saves, and the first useful day before expanding the number of screens. We should agree on the audience and next feature before implementing these proposals. Backend hosting and paid-plan decisions remain separate follow-ups.
