# Rename Plan — New Name, Codebase Migration & Sequencing

**Date:** 2026-09-09
**Status:** Recommendation ready to execute — founder picks the name, then the phases below run in order.

---

## 1. The decision

### Recommendation: **Kenning**

| | Why it fits |
|---|---|
| **Meaning** | "Ken" = *to know*; range of knowledge. A *kenning* is the Old Norse device that renames a thing with a vivid compressed metaphor ("whale-road" = the sea). |
| **Product truth** | The product renames your scattered life-data into one thing you *know*: "the private AI that actually knows your life." Name = category = tagline. |
| **Form** | One word, two syllables, verb-able ("Let Kenning…"), distinctive in a sea of "-ly/-ai/-io" SaaS names. |
| **Screen result (2026-09-09)** | No consumer app collision found. Only overlaps: Kenning Associates (B2B executive-search consultancy, different market), antmicro/kenning (ML compiler research framework, different category, different audience), various personal names. |
| **Domain reality** | kenning.ai / getkenning.com / kenningapp.com class of domains are the realistic plays; .com alone is likely parked — verify at purchase time. |

### Backup: **Selvage**

The self-finished edge of fabric that keeps it from unraveling — *the edge that holds everything together*. Screens cleanest of all candidates (only a quilting term, a surname, and one small KY software shop). Slightly more abstract; excellent story if Kenning is ever contested.

### Rejected this round (verified collisions)

Keelson (existing app + OSS project), Aumbry (PyPI library + CMS, spelling burden), Pith (supplements platform + highlighter app), Kept (four-plus products: home-maintenance app, savings app, Chris Powell fitness app, read-later app), Stemma (Teradata-acquired + 2026 insurance-AI startup).

> **Before public launch:** run USPTO TESS + EUIPO checks on class 9 (software) and 42 (SaaS), buy the domain(s), secure @kenningapp-style handles, and do a quick cultural/linguistic check. Cost: a few hundred dollars and a week. The Orovi→Vyra backlash case in the research docs is the proof this step isn't optional.

---

## 2. What's actually in the codebase (measured 2026-09-09)

Case-sensitive counts across `hub/src`, `hub/tests`, `web/app`, `web/components`, `web/lib`, `web/hooks`, `web/tests`:

| Form | Count | Where it lives |
|------|-------|----------------|
| `Orovi` | 810 | UI strings, docs, comments, "Orovi couldn't reach the hub" copy |
| `orovi` | 475 | Python package (`src/orovi`), imports, localStorage keys (`orovi.*`, 15 distinct keys), `OROVI_ENV` env var, `orovi.db` default, `orovi-hub` package name, asset filenames (`orovi-icon-*.png`) |
| `Orovi` | 23 | **Leftovers missed by the Sep 7 rename** — user-facing strings (error copy, empty states) in analytics, focus, statistics pages |
| docs | 420 | Historical documents (mostly `docs/`) |
| worktrees | — | `.freebuff/worktrees/*` copies — excluded from any sweep |

**Key findings:**
- There is **no single brand constant** — strings are scattered literals. Part of the fix is introducing one.
- The old-name leftovers (23 × "Orovi") prove a manual approach already failed once. The sweep must be mechanical + verified by grep-zero.
- Data-compat layer exists (`localStorage` keys, `orovi.db`, env vars) — renaming these has migration implications, handled in phase 3.

---

## 3. The migration, phased

**Standing rules for every phase:** run `grep -riE "orovi|orovi"` expecting zero in touched scopes (excluding docs history + worktrees); run hub pytest + web vitest + both typechecks; commit per phase so any regression is bisectable.

### Phase 0 — Decision & guardrails (before touching code)
- Founder confirms the name (Kenning recommended; Selvage backup).
- Trademark prelim check + domain purchase + handle reservations.
- Freeze: no feature work during phases 1–3.

### Phase 1 — Introduce the brand source of truth (low risk, high leverage)
1. Web: `web/lib/brand.ts` exporting `export const APP_NAME = "Kenning"` (+ `APP_TAGLINE`). This file becomes the only place the literal lives in app code.
2. Web: replace `Orovi`/`Orovi` UI literals in `app/` + `components/` with `APP_NAME` interpolation — mechanical sed + manual review of each hit (~1,058 strings, mostly error/empty-state copy).
3. Hub: add `APP_NAME` to settings (`config/settings.py`), default "Kenning".
4. Also fix the 23 "Orovi" leftovers here — they ride the same sweep.

### Phase 2 — Python package & identifiers (the big mechanical move)
1. `git mv hub/src/orovi hub/src/kenning`.
2. Global rename in hub: `from orovi.` → `from kenning.`, `import orovi` → `import kenning`, `orovi.` in configs; `pyproject.toml` `name = "kenning-hub"`; mypy/ruff path configs.
3. Verify: full hub suite green + `grep -rE "\borovi\b" hub/src hub/tests` → zero.

### Phase 3 — Persistence, env & storage compatibility (the careful one)
1. **localStorage keys (`orovi.*`, 15 keys):** add a versioned migration — on boot, if `orovi.*` exists and `kenning.*` doesn't, copy values to the new keys and keep a fallback read for one release. Never silently drop user settings/sessions.
2. **`orovi.db` default:** default becomes `kenning.db`; if only `orovi.db` exists at startup, rename/copy it (log the action). Alembic `alembic_version` lives inside the DB — no migration-script path changes needed.
3. **Env vars:** support `KENNING_ENV` with `OROVI_ENV` read as legacy fallback (pydantic alias list); same for `KENNING_COMPANION_PROMPT` etc. Document in `.env.example` (rename `OROVI_*` → `KENNING_*` there).
4. **Supabase/storage bucket names** if any contain `orovi` — check & rename with a data migration.

### Phase 4 — Web app identity surface
1. `web/package.json` name; PWA manifest name/short_name; `app/layout.tsx` metadata; icon assets `orovi-icon-*.png` → regenerate as `kenning-icon-*.png` (a rename of files + manifest refs; visual redesign of the mark is explicitly out of scope here).
2. `offline.html`, og-image alt text, landing page copy.
3. localStorage/session constants under `web/lib` (`orovi.session.*` etc.) — covered by the phase 3 migration utility.

### Phase 5 — Tests, docs, polish
1. Update test fixtures/assertions that reference brand strings (75 hits in `web/tests`, 119 in `hub/tests` — most ride along automatically once src is renamed).
2. `docs/`: add a dated rename note to `Development_Log.md` and `Launch-Report.md`; **leave historical docs' old-name mentions as-is** (they're history) except active guides (README, setup, onboarding).
3. Final verification: `grep -riE "orovi|orovi"` across hub/src, hub/tests, hub/alembic, web/app, web/components, web/lib, web/hooks, web/tests, root configs → **zero**; hub pytest; web vitest; both typechecks; boot the stack once and click through inbox/calendar/memory/focus.

### Estimated effort
Phases 1–5 are roughly a focused day of agent work given the suite coverage — the risky parts (phase 3 storage compat) are small and isolated. The long pole is phase 0 (trademark/domain), which runs in parallel.

---

## 4. Why not keep shopping for names

The 2026-09-09 audit screened 16 names across two sessions; every clean short English word in the semantic neighborhood is taken. Kenning is *meaning-true* (it literally encodes "knowing"), screens cleanest, and every week of delay costs launch momentum. Pick it (or Selvage), run the phase-0 checks, and execute.
