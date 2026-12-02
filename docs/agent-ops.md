# Agent Operating Rules (guardrails + memory)

Rules for any agent working on this repo. The point is to stop the
mistakes that actually happened once, and to make the *known* failure
modes cheap. This file is the repo's "memory": when a session learns
something the hard way, record it here in one line so the next session
does not repeat it.

## Hard limits (ask before crossing)

These require an explicit "yes" from the human. No exception for
"obviously fine" — if it is on this list, ask.

1. **No big model downloads without asking.** "Small" means ≤ ~3 GB on
   disk. The FLUX incident: an 8.3 GB model was pulled and 11 GB of RAM
   held without a check-in, because a planned small model (FLUX.2 Klein,
   via Ollama) turned out to be macOS-only at runtime. Rule: state the
   size, the RAM cost, and the alternative *before* downloading anything
   over ~1 GB.
2. **No live social posts.** `scripts/publish_social.py --live` and
   `POST /api/v1/social/publish` post to real accounts. Dry-run is the
   default; a live run needs explicit approval. `check_social_keys.py
   --live-verify` is read-only and always allowed.
3. **No global/system installs.** No `apt`, `rustup`, or global `npm`
   without asking. Project-local installs (`npm install` inside the
   repo, venv packages) are fine.
4. **No production deploys, no `git push`, no destructive commands**
   (deleting DBs, `git reset`, pruning user data) without asking.
5. **Ask before stopping or starting the user's services.** The user
   has said both "turn everything off" and "bring it back up" — never
   assume the desired state.
6. **No signing up for paid services or spending real money.** The X API
   is pay-per-use; buying credits or activating a paid tier requires
   approval.

## Memory (lessons already paid for)

- **Branding:** user-facing/product name is **Orovi**. The Python
  package, env vars, and some types are still `orovi` **on purpose** —
  renaming internals is risk for zero user benefit. Never "fix" the
  internal name.
- **X API pricing changed (2026):** pay-per-use for new developers,
  no subscription. `$0.015`/post, **`$0.20`/post-with-URL**, read
  ~`$0.005`. The launch week costs ~$0.50. Verify against
  docs.x.com before writing anything about tiers.
- **Image generation on this CPU box:** SD-Turbo via koboldcpp
  (~2.7 GB, ~2.3 GB RAM) does ~3 min/image; FLUX.1-schnell took ~30 min
  and 11 GB RAM — never default to FLUX here. `docker-compose.images.yml`
  + `scripts/generate_launch_images.py` is the recipe. Models live in
  `hub/models/sd/`.
- **The stack (dev):** Supabase (12 docker containers) + Ollama
  (qwen3:8b) + hub (`uvicorn orovi.main:app`, port 8000, from `hub/`) +
  web (`npx next dev`, port 3000, from `web/`). Dev account:
  `ceo@orovi.local` / `OroviCEO2026!`. Supabase start:
  `~/.local/bin/supabase start` from `hub/`.
- **OAuth 1.0a signing is pinned** against the RFC 5849 vector in
  `tests/unit/test_x_oauth_signature.py`. Reuse
  `build_oauth_header()` from `x_api_v2_provider.py`; never hand-roll a
  second signer.
- **Wrong working directory silently lies.** Settings load `.env` from
  the cwd — running hub scripts from the repo root gives misleading
  defaults. `check_social_keys.py` now fails fast on this; run hub
  commands from `hub/`.
- **`.env` files are gitignored; secrets live in `hub/.env` and
  `web/.env.local`.** Never print or commit them.
- **Kill wedged generations before assuming.** If a generation or
  download looks stuck, check `docker stats`/process CPU first — a
  client disconnect can leave the container idle with a dead request.
- **A stale `.next` cache breaks `next dev`** (missing
  `routes-manifest.json`). Fix: `rm -rf web/.next` and restart.

## Cost rules

- Never run the same expensive thing twice to "check": the image set
  takes ~25 min on CPU; the full test suite is 5 s — prefer cheap
  verification, run the expensive thing once, detached with logs.
- X API costs real money only on posts (see above). `--live-verify` is
  ~$0.005 and only when explicitly requested.
- Check `docker stats` / `free -h` before assuming a service is
  healthy or that RAM is the problem.

## Where these are enforced in code

- `hub/scripts/publish_social.py` — dry-run by default; live publish
  without keys fails closed (`social_not_configured`, 503).
- `hub/scripts/check_social_keys.py` — exit codes 0/1/2; wrong-cwd
  fast-fail; `--live-verify` is read-only.
- `hub/src/orovi/config/settings.py` — production refuses to boot
  without secrets or with missing social keys when enabled.
- `desktop/` — the shell never downloads more than one model and pins
  its checksum before use.
