# Customer Support

Orovi's support surface is deliberately small and privacy-forward: a
**contact form** in the app, a **ticket inbox** on the hub, and a
**diagnostics block** that proves "we don't need your journal to debug
your problem."

## How a user reaches support

1. Sidebar → **Help** (`/support`) shows the FAQ, the ticket form, and a
   **Copy diagnostics** button.
2. The form POSTs to `POST /api/v1/support/tickets` (authenticated).
3. The ticket lands in the `support_tickets` table — local SQLite in
   dev, Supabase in production — and appears in the inbox.

## The inbox

Triage without opening the browser (no server needed, reads the store
directly):

```bash
# from hub/
.venv/bin/python -m scripts.support_inbox              # open tickets
.venv/bin/python -m scripts.support_inbox --status all  # everything
.venv/bin/python -m scripts.support_inbox --show <id>   # full ticket
.venv/bin/python -m scripts.support_inbox --close <id>  # resolve
.venv/bin/python -m scripts.support_inbox --export inbox.json
```

API equivalents: `GET /api/v1/support/tickets` (`?status=open|closed`),
`PATCH /api/v1/support/tickets/{id}/close`.

## The diagnostics contract (privacy rule — non-negotiable)

`GET /api/v1/support/diagnostics` returns **only** non-personal system
facts: env mode, storage backend, database driver, Ollama endpoint,
active model, social provider status, server time.

**It must never contain user content** — no journal text, no task
titles, no notes, no contact details. The rule is enforced by two
regression tests (`test_support_service.py`,
`tests/integration/test_support.py`) that assert the forbidden keys
never appear in the payload. If a support case needs content, ask for a
screenshot — do not add content to the diagnostics payload.

## Triage guidance

| Diagnostic | Meaning / when to worry |
|---|---|
| `orovi_env` | `development` vs `production` — affects guard rails |
| `storage_backend` | `local` (SQLite) vs `supabase` (hosted) |
| `database_driver` | `sqlite` — driver in `DATABASE_URL` |
| `ollama_base_url` | where the AI layer expects Ollama |
| `ai_default_model` | the model the AI coach uses |
| `social_configured` | whether the X/webhook provider has keys |

## Common tickets

- **"The AI isn't answering"** → check Ollama reachable + model
  installed; first run downloads ~1.9 GB once.
- **"Journal won't sync"** → offline-first merge; ask which devices and
  whether the hub was reachable.
- **"Where's my data?"** → it's local; point at the Privacy page.
- **"Can you see my journal?"** → no; the diagnostics block contains
  nothing personal by design — this is the product promise made
  verifiable.

## Roadmap notes

- Email/notification delivery for ticket replies is not built yet — the
  inbox is the source of truth; reply out-of-band for now.
- Production migration for `support_tickets` ships with the alembic
  path (migration `9f41a7c2d3e5`).
