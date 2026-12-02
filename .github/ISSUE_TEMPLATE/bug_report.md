---
name: Bug Report
about: Report unexpected behavior — specify 4-Feature Core (Task/Journal/Goal/Chat) or Experimental Surface (Calendar/Habits/Reading/Stats/Voice/Focus/Social/Support)
labels: bug
---

## Issue Type
- [ ] 4-Feature Core System (Task Manager / Journal / Goals / AI Chat — the verified MVP per docs/market-research/06-mvp-and-monetization.md)
- [ ] Experimental Surface (Calendar / Reading Tracker / Habits / Statistics / Voice / Automation / Social Pipeline / Focus Sessions / Support / Tauri Desktop Shell)

## Brand Verification (auto-checked)
- Reported against Orovi (current user-facing brand, post-2026-09-07 branding sweep; internal package `orovi`).
- Not Aroha / Kenning (historical names — see docs/market-research/09-rename-execution-plan.md for context).

## Environment
- `OROVI_ENV=` (development / production — see hub/.env.example, verified 2026-09-13)
- `CLOUD_AI_ENABLED=` (false by default — ADR-013 guardrail; if true, provider = `CLOUD_AI_DEFAULT_MODEL` / OpenRouter `:free` or BYOK)
- `AI_DEFAULT_ACTIVE_MODEL=` (default `qwen3:8b`; was `llama3.1` before Sep 7 upgrade per docs/Development_Log.md)
- Desktop: Tauri v2 (`desktop/src-tauri/src/` — Rust shell; verified file count: 61 files, 6 `.rs`; build requires Rust toolchain — see docs/Launch-Report.md §2)
- Web: Next.js (`@tanstack/react-query` v5.59.16 per web/package.json; verified clean — 0 Aroha references in web/app source per grep audit)

## Description
<!-- Clear, concise description of the issue -->

## Steps to Reproduce
1. 
2. 
3. 

## Expected Behavior
<!-- What should happen -->

## Actual Behavior
<!-- What actually happens -->

## Storage / Context Reference (for developers)
- SQLite: `sqlite:///./orovi.db` (`.env.example` default) — local cache / offline queue (ADR-003 / ADR-009).
- Supabase: optional (`PRIMARY_STORAGE=supabase`) — primary persistent store (ADR-002).
- `TableStore` / `CacheStore` split (ADR-009): application layer uses single-row CRUD (`TableStore`); sync engine uses bulk-only (`CacheStore.bulk_upsert`, `bulk_delete`).
- Memory: archive-not-delete (`is_archived` column on `AIMemory`, ADR-011) — never silent deletion.
- Streaming: NDJSON (`application/x-ndjson`, ADR-012) — `stream_chat()` returns `AsyncIterator[ChatStreamChunk]`.

## Logs / Evidence
<!-- Attach logs from `hub/src/orovi/config/logging.py` (structlog); include correlation-id from middleware (`hub/src/orovi/presentation/api/middleware.py`) -->
