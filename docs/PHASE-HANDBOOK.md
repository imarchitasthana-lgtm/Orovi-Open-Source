# Orovi Project Phase Handbook

> Consolidated state across every pillar redesign, kept honest.

This doc replaces the per-pillar `*-redesign.md` as the **starting point**
for any newcomer. Read this first, then drill into the relevant pillar's
source-of-truth. It exists because the per-pillar docs were each written
in isolation and the cumulative drift is now visible.

---

## Pillar status (current)

Each pillar's column tracks: code shipped, test coverage, tsc-clean status,
and the docs that read first. **Updated** = tests + types + docs all agree
with the current implementation. **In flight** = component or deriver is in
code but the page/route/integration is not yet wired.

| Pillar           | Code | Tests | TSC | Docs   | Notes                                                                                  |
|------------------|------|-------|-----|--------|----------------------------------------------------------------------------------------|
| Dashboard        | ✅ ship | ✅ green | ✅ clean | design-system README + frontend/01-design-bible | Personalized variant + 16-widget meta-layer grid both live. |
| AI assistant     | ✅ ship | ✅ green | ⚠️ drift | (none) | 10 components in `app/(app)/ai/components/`. No central source-of-truth doc. |
| Navigation       | ✅ ship | ✅ green | ⚠️ drift | (none) | Sidebar + topbar + mobile-bottom-nav triad live; adaptive dispatcher routes per surface. |
| Onboarding       | ✅ ship | ✅ green | ⚠️ drift | onboarding-redesign | 12 components wired; ends on personalized dashboard seed. |
| Design system    | ✅ ship | ✅ green | ✅ clean | design-system/README + 01-tokens..04-accessibility | Tokens are the single binding source. Audit table in `design-system/README.md`. |
| Tasks            | ✅ ship | ✅ green | ✅ clean | (none) | `derive-focus`, `derive-priority`, `energy-recommend`, NL parse + breakdown dialogs live. |
| Goals            | ✅ ship | ✅ green | ⚠️ drift | goal-redesign | Roadmap generator, weekly review, milestone map, health score. |
| Journal          | ✅ ship | ✅ green | ⚠️ drift | journal-redesign | Derivers + components live; full dashboard at `/journal`. **Note**: earlier redirect-page test was rewritten (this phase) when /journal became a real dashboard, not a redirect. |
| Knowledge        | ✅ ship | ✅ green | ⚠️ drift | knowledge-redesign | Second-brain graph, learning mode, semantic search, document viewer all live. |
| Calendar         | ✅ ship | ✅ green | ⚠️ drift | calendar-redesign | Time-blocking + AI suggestions + goal alignment all live. |
| Analytics        | ✅ ship | ✅ green | ⚠️ drift | analytics-redesign | **In flight**: derivers healthy after this phase's analyticsInsight fix, but the `/analytics` route itself isn't wired yet — composition candidate. |
| Automation       | ✅ ship | ✅ green | ⚠️ drift | automation-redesign | Suggestions + NL builder + permission system live. Drain routing table widens `dashboard.update` only today — 6 other kinds return "not configured.". |
| Notifications    | ✅ ship | ✅ green | ⚠️ drift | notifications-redesign | Batched inbox + daily briefing + evening review + quiet-work derivers live. |
| Memory           | ✅ ship | ✅ green | ⚠️ drift | memory-redesign | Transparency + timeline + search live. |
| Search / command | ✅ ship | ✅ green | ⚠️ drift | search-redesign | Universal command palette + semantic search live. |
| Settings         | ✅ ship | ✅ green | ⚠️ drift | settings-source-of-truth | Full control panel + personalization + status tiles live. |
| Trust / privacy  | ✅ ship | ✅ green | ⚠️ drift | trust-center-redesign | Data ownership dashboard + memory transparency + export/delete live. |
| Voice            | ✅ ship | ✅ green | ⚠️ drift | voice-source-of-truth | State machine + intents + confirmation + privacy card live. |
| Personalization  | ✅ ship | ✅ green | ⚠️ drift | (none) | Widget grid + workspace persistence live. |
| Projects         | ✅ ship | ✅ green | ⚠️ drift | projects-redesign | Health/insights/summaries/templates live. **Note**: anchor rename this phase to keep momentum math sensible on a per-week basis. |
| Focus            | ✅ ship | ✅ green | ⚠️ drift | focus-redesign | Session preview/quality/recommendation + ambient composers live. |
| Responsive       | ✅ ship | ✅ green | ✅ clean | responsive-adaptation | Adaptive dispatcher + primitives + capture composer + mobile-bottom-nav live. |
| Onboarding walkthrough | ✅ ship | ✅ green | ⚠️ drift | onboarding-redesign | Hint + walkthrough-controller layered on the static flow. |

**TSC clean** means the pillar compiles cleanly under `tsc --noEmit`.
**Drift** means the pillar compiles, but pre-existing type errors in
neighbouring call-sites persist. None of these are regressions of recent
work.

---

## Conventions that earn their keep

These have paid for themselves repeatedly; keep them.

### 1. Pure derivers consume typed inputs and return typed outputs

Each `<feature>/derive-<concern>.ts` owns an `__testables` export so
edge-case branches can be probed without spelunking the file. Pure logic
in `lib/`, orchestration in `hooks/`. No deriver imports another deriver.

### 2. State machines have a closed union + a reducer

Voice, settings, dashboard, memory, outbox — every state machine ships
as `{ type: "<verb>"; payload: T }` actions + a `reducer` that's the
total transition function. New actions require a reducer case or
TypeScript catches it.

### 3. Components consume the design-system barrel

Anything in `web/components/ui/` is a primitive. Anything outside that
directory is a feature composition. The barrel enforce this; never
import from a primitive file directly.

### 4. Tests construct deterministic fixtures via `_factories.ts`

Per-pillar `_factories.ts` helpers expose `make<Input>(overrides)` for
every deriver. Tests use overrides to push specific branches; the
defaults encode the project's "typical happy path". This makes
`derive-next-actions` and `derive-project-health` trivially re-targetable
when business rules shift.

### 5. Queries are the only place `useQuery` lives

Every fetch goes through a `<feature>/hooks/use-<feature>.ts` hook
returning a query-keyed `useQuery`. Components never touch
`@tanstack/react-query` directly. This keeps the QueryClient boundary
swappable and centralises auth-coupled fetchers.

---

## Diagnostic playbook (what we learnt the hard way)

These three failure modes ate the most time this phase. They're
canonical now.

### Failure mode A — type-import used as a runtime value

`__types_consumed = { ..., AnalyticsInsight }` where the file imports
`import { type AnalyticsInsight }` makes `AnalyticsInsight` `undefined`
at runtime. The module crashes the first time any test tries to import
it. **Fix**: don't reference types at runtime. Use `void X;` or omit
the symbol entirely. If you must include it, import it as a value (a
real export), not a `type`.

### Failure mode B — vitest hoists `vi.mock` above top-level statements

`vi.mock("@/hooks/use-foo", () => ({ useFoo: vi.fn() }))` followed by
`const useFoo = vi.fn()` puts the factory's closure in the **temporal
dead zone** at hoist time. The mock factory runs before any `const`
declaration. **Fix**: `vi.hoisted(() => ({ useFoo: vi.fn() }))` exposes
a hoist-safe reference; the factory closes over it, the test seeds it
later. A two-line idiom that saves a debugging hour.

### Failure mode C — vitest must run from `web/`, not the repo root

`vitest.config.ts` defines `@/...` aliases relative to `__dirname`,
which is the **directory containing the config** — `web/`. Running
`vitest` from the repo root makes the aliases resolve to the repo root
and every component test fails to import. **Always**: `cd web && npx
vitest run …`. The shell working directory matters; the path resolution
isn't re-anchored.

### Bonus — the stale worktree trap

`.freebuff/worktrees/<uuid>/` sometimes mirrors the whole project for
in-place editing. If a worktree isn't cleaned up at session end, vitest
can discover its duplicate `tests/` set, doubling the scope. The
worktree has no `node_modules` so its workers abort, manifesting as
"N failed | no tests" when stale cwd collides with discovery. Always
delete the worktree directory at session end.

---

## Open work, ranked by leverage

These are not regressions — they're follow-ups. Listed top-down so the
top of the list is the highest-leverage single change.

1. **Wire the analytics dashboard surface.** The derivers are healthy;
   the `/analytics` page is missing. ~250-line composition milestone.
2. **Complete the outbox dispatch table.** Today only `dashboard.update`
   routes through `defaultDispatcher`. The remaining 6 `OutboxKind`
   values (`task.create`, `task.update`, `journal.create`, `note.create`,
   `goal.update`, `calendar.update`) return an explicit "not-configured"
   error. The pipe is built; the routers need the endpoints.
3. **Consolidate localStorage hooks.** `useLocalStorage`,
   `useDashboardState`, `useInteractionLog`, and the outbox reducer each
   maintain their own localStorage hydration independently. A single
   `useSyncStorage(key)` provider that owns the cross-tab event bus would
   replace 4× duplication.
4. **Close the remaining tsc drift.** Pre-existing errors in the
   `Polaris` family of components and the `Button asChild`
   polymorphism inherit through every consumer. A targeted rewrite of
   the `Button` polymorphic type would lift the whole Pillars family.
5. **Rename `PROJECTS_VELOCITY_ANCHOR → VELOCITY_HEALTHY_PER_WEEK`** so
   the unit lives in the symbol name and the next maintainer can't
   accidentally reinstate the per-year/per-week landmine.
6. **Add the analytics pillar source-of-truth doc** to match the
   pattern used for voice, settings, design-system, journal, knowledge,
   memory, etc. Currently the only place to read about the pillar is the
   implementations.
7. **Move `dashboard-personalized.tsx` to `useDashboard()`** rather
   than composing with three distinct hooks inline. Lower coupling
   between route and store.

---

*Orovi source-of-truth index. Append (don't overwrite) when a pillar
gets a meaningful new constraint.*
