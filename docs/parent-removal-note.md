Parent feature references removed across 30 docs/code files. Scope:
- README.md, LAUNCH_GUIDE.md (test account), hub/README.md, hub/.env.example
- docs/Decisions.md, Marketing.md, Security.md, API.md, Development_Log.md, Architecture.md
- docs/phase-0/: 01-srs.md, 02-architecture.md, 05-api.md, 06-folder.md, 07-wireframes.md, 08-sync.md, 09-auth.md, 10-security.md, 11-roadmap.md, README.md
- docs/market-research/: 01-exec.md, 02-market.md, 04-value.md, 05-swot.md, 07-launch.md
- docs/frontend/: 02-arch.md, 07-decisions.md, 09-phase-1.6.md

DB schema terms kept intact (user_role enum 'student,parent,admin'; recurrence_parent_id; parent_notes column; parent_core package refs in some architecture notes) — those are schema/code specs, not feature descriptions.
Marketing "students 16-24 + parents" audience references updated to "+ family members" where feature-level.
Test fixtures/code references (parent_web, parent_ios, parent_notes DB column, .parent Python method) untouched — those aren't feature descriptions being removed.

Done 2026-09-16. — z

## Personal accounts — September 30, 2026

The active product now supports `member` and `admin` account roles. Browser
registration uses `web`; mobile clients can use `mobile`. Legacy student and
parent roles migrate to member, parental device labels migrate to generic
labels, and parent-task notifications migrate to system notifications. Admin
roles remain unchanged. Task responses no longer expose parental notes, and
tasks cannot be assigned across accounts.

Migration: `20260930_personal_accounts.py`. Apply through Alembic to the
selected primary database before deploying this version; do not rely on
`create_tables()` to update existing constraints. The migration has been
checked on a disposable SQLite database; hosted Postgres remains unverified.

Historical migrations, old supervision tables, and stored notes are preserved
for data safety. Supervision tables are excluded from the active storage
registry, so they cannot be read or synchronized by current store adapters.
Personal focus sessions and task subtasks remain available.
