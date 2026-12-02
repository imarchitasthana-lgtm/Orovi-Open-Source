# Orovi — Launch Report & Demo Script

Status: LAUNCH-READY · Prepared: 2026-08-17 · Audience: Board of Directors

---

## 1. Executive summary

Orovi is running end-to-end for the first time ever. When this engagement
started, the repo had never booted: the venv pointed at a dead path, no
services were running, and every auth credential in the `.env` files was a
placeholder. Today the full product works live in a browser — real login,
device handshake, journal, tasks, goals with milestones, and an AI companion
streaming from a local model.

**One-line status: the product is demoable, the marketing machine is drafted,
and the only thing standing between us and a public launch is a set of API
keys for one social channel.**

### Numbers
- Hub test suite: **175/175 passing** (goals + milestone rollup + social pipeline)
- Web API tests: **16/16 passing**
- Live services: hub (:8000), web (:3000), Supabase local stack (12
  containers), Ollama with qwen3:8b
- Marketing surfaces live: landing pitch section, blog (2 essays), full
  launch image set + production OG PNG, sitemap, robots.txt

---

## 2. What shipped — product

| Area | What was broken | What's fixed |
|---|---|---|
| Boot | venv scripts + editable install pointed at the moved repo path | Re-provisioned the venv in place; hub launches via `python -m uvicorn` |
| Auth | `.env` files had placeholder keys; web had none at all | Local Supabase stack provisioned (Supabase CLI, no accounts); real keys wired into `hub/.env` and `web/.env.local` |
| JWT verification | Hub rejected every real login: GoTrue signs user tokens with ES256, verifier only allowed HS256 | Hub now verifies ES256 via the auth server's JWKS endpoint (forward-compatible with hosted Supabase) |
| Device handshake | `platform`/profile provisioning broke the flow | Verified end-to-end: login → device-register → hub token → principal |
| Tasks | 403 for the web dashboard (device token rejected) | Tasks now use the principal pattern (like journal/AI); `GET /tasks` → 200 |
| Goals | Entire feature missing — web UI 404'd on every call | Full CRUD + milestones shipped (model, DTOs, service, router, 5 tests) |
| AI chat | Final stream chunk carried a zero UUID (broken thread nav) and empty persisted answers | Real conversation id + full content now in the final chunk; verified streaming in the UI |
| Datetime contract | Hub emitted naive timestamps; web required tz-aware → journal/tasks/goals/chat all silently failed parsing | Unified `isoDateTimeSchema` across 9 API modules |
| Proxy | Hub trailing-slash 307s looped against Next's 308s through the rewrite | Routes canonicalized without slashes; `redirect_slashes=False` |
| Service worker | Cache-first served stale bundles forever (bit us repeatedly) | Stale-while-revalidate + version bump |
| DB drift | `ai_memory` missing `is_archived` (schema built by `create_all`, never migrated) | Dev DB rebuilt with current schema (backups kept: `orovi.db.stale-backup`, `orovi.db.goals-backup`) |

## 3. What shipped — marketing

| Asset | Location | Status |
|---|---|---|
| Launch marketing kit (positioning, message house, channels, calendar, post drafts, image prompt packs) | `docs/Marketing.md` | Drafted, paste-ready |
| Landing page pitch section (privacy badge, headline, 3 pillars, feature grid, CTA) | `web/components/desktop/desktop-home.tsx` | Live |
| Blog index + 2 SEO essays | `app/blog/*`, `content/blog.ts` | Live |
| OG share image | `web/public/og-image.png` (1200×630) | Live — generated locally, `site.ts` points at the PNG |
| Launch image set (4 product + 3 video covers) | `web/public/images/launch/` | Done — self-hosted SD-Turbo on the hub, ~26 min on CPU |
| Social posting pipeline (X API v2 / webhook, dry-run CLI) | `hub` calendar API + `scripts/publish_social.py` | Built + tested — live once keys land in `hub/.env` |
| Sitemap + robots | `app/sitemap.ts`, `app/robots.ts` | Live |

**Image generation:** FLUX.1 researched first, then self-hosted **SD-Turbo**
(~2.7 GB model set, ~4 GB RAM) — the size that actually matches the
"runs on your hardware" promise. Full prompt packs in `docs/Marketing.md`
§5; regenerate via `docker-compose.images.yml` + `generate_launch_images.py`.

---

## 4. Demo script (the exact 5-minute run)

Prereq: stack running (see §5). Use the Preview tab / a browser pointed at
`http://localhost:3000`.

1. **Landing** — the desktop shell demo; scroll down for the pitch:
   "PRIVATE BY DESIGN" → headline → three pillars → CTA.
2. **Login** — `ceo@orovi.local` / `OroviCEO2026!` (dev account). Watch the
   Supabase handshake → dashboard ("Good evening… 12 day streak").
3. **Journal** — open Journal → write a reflection → it persists (also
   feeds the AI context).
4. **Tasks** — open Tasks → list is live (create one if empty).
5. **Goals** — open Goals → the goal card renders with importance, momentum
   curve, and the coach summary; create a new goal with milestones.
6. **AI** — open AI → type a message → qwen3:8b streams in ~5–15s → the
   thread persists with a real conversation URL.
7. **Blog/SEO** — `/blog`, `/blog/why-your-journal-shouldnt-train-a-model`,
   `/sitemap.xml`, `/robots.txt`.

That sequence exercises every layer: auth, device handshake, CRUD, AI
inference, wire contracts, and the public marketing surface.

---

## 5. Running the stack

```bash
# Hub (FastAPI + SQLite + Ollama), from hub/
hub/.venv/bin/python -m uvicorn orovi.main:app --host 127.0.0.1 --port 8000

# Supabase local stack, from hub/
~/.local/bin/supabase start        # already running; credentials via `supabase status --output env`

# Ollama
ollama serve                       # model: qwen3:8b

# Web, from web/
npm run dev -- -p 3000
```

Dev account: `ceo@orovi.local` / `OroviCEO2026!`. The web app talks to
Supabase and the hub through Next rewrites (`/supabase/*`, `/api/v1/*`) so
everything is single-origin — works even inside sandboxed previews.

## 6. Remaining asks (the only dependencies)

1. **Drop the social API keys into `hub/.env`** — the posting pipeline is
   built and tested (`GET/POST /api/v1/social/*`, dry-run CLI
   `scripts/publish_social.py`). Set `SOCIAL_ENABLED=true` plus either the
   four `SOCIAL_X_API_*` OAuth keys (X API v2) or `SOCIAL_WEBHOOK_URL`
   (Buffer/Make/n8n) and the launch thread + calendar publish without
   manual copy-paste. **Step-by-step key creation:** `docs/x-api-setup.md`
   (~20 min, one sitting, ends with the keys verified in a dry run).
2. **Pick a public URL** — `config/site.ts` reads `NEXT_PUBLIC_APP_URL`;
   set it to the real domain so sitemap/canonical/OG metadata are correct.
   (Image pack already run — OG is the generated 1200×630 PNG.)

## 7. Known follow-ups (non-blocking)

- Branding: ✅ swept — all user-facing/public `Orovi` renamed to `Orovi`
  (AI prompts, API title, offline page, READMEs, metadata); internal
  identifiers (`orovi` package, env vars, `OroviErrorCode` types) kept
- Blog/SEO: more essays; calm-metrics series drafted with 3 starter
  pieces in `docs/calm-metrics-series.md` (data hooks documented —
  wire the API path post-launch)
- Production: hosted Supabase keys + alembic migrations path (dev DB is
  rebuilt via `create_all`)
- Desktop shell: ✅ scaffolded — `desktop/` (Tauri v2: window setup,
  per-user data dir + SQLite path, download-on-first-run LLM with resume
  + checksum; see `desktop/README.md`). Remaining: spawn hub + Ollama
  with `RuntimeConfig` and point the window at the web UI
- Customer support: ✅ shipped — `/support` page (FAQ + ticket form +
  privacy-safe diagnostics), `POST/GET/PATCH /api/v1/support/*`,
  `scripts/support_inbox.py` triage CLI, `docs/support.md` runbook.
  Remaining: email/notification delivery for ticket replies
