# Trust Center — Design Source of Truth

This document is the contract every Trust-pillar file (lib / components / routes / tests) follows. If you add a closed-set list, an enum, or a behavior that diverges from this doc, update the doc first.

## 1. Product framing

Trust is built through transparency. Most AI apps ask users to trust them. Orovi should prove why users can trust it.

The Trust Center replaces the generic Settings page with eight privacy-first surfaces — Data ownership, AI permissions, Memory transparency, Connected apps, Storage, Security, Export, Deletion.

Privacy language is graded. We never use legalese as a substitute for plain speech. We never show raw bytes; we never show streaks or scores; we never rush destructive flows.

## 2. Closed-set grammar

Ten closed-set enums govern every toggle, format, scope, and storage location:

- `DATA_CATEGORIES`: tasks, goals, journal, knowledge, memories, projects, files, ai_interactions
- `AI_PERMISSION_ACTIONS`: read, suggest, remember, automate
- `AI_ACCESS_AUDIENCES`: private_only, internal_only, team_shareable
- `STORAGE_LOCATIONS`: local_on_device, encrypted_cloud, transient_sync, transcript_only
- `EXPORT_FORMATS`: json, csv, markdown, html_pretty
- `AI_PROFILE_KINDS`: concise, detailed, encouraging, analytical, minimal
- `SECURITY_EVENT_KINDS`: 11 event kinds (login_success, login_failure, logout, password_change, session_revoked, suspicious_login_observed, two_factor_enrolled, two_factor_disabled, api_key_created, device_added, device_removed)
- `CONNECTED_APP_SCOPES`: calendar, email_compose, cloud_storage, productivity_tool, reading_source, ai_service
- `CONNECTED_APP_STATUSES`: active, paused, expired, disconnected
- `DELETION_KINDS`: single_item, category_wipe, ai_memory_clear, full_account
- `DELETION_RINGS`: read_only, write_safe, destructive

Adding a sixth permission action, an eighth data category, or a 13th security event kind must update this doc, the corresponding enum, and the picker/deriver.

## 3. Inbound surface — `TrustCenterInputs`

A single typed bundle the derivers consume without crossing into sibling lib folders. The bundle carries lite projections from every pillar so the Trust Center can summarize without sampling:

```ts
interface TrustCenterInputs {
  counts: Record<DataCategory, number>;
  storage: Record<DataCategory, StorageRecord>;
  permissions: Record<DataCategory, AIPermissionToggle>;
  memories: MemoryRecord[];
  connections: ConnectedApp[];
  security_events: SecurityEvent[];
  sessions: DeviceSession[];
  habit_data: {
    tasks: TaskLite[];
    goals: GoalLite[];
    journal: JournalEntryLite[];
    knowledge: KnowledgeNoteLite[];
    projects: ProjectLite[];
    files: FileLite[];
    ai_interactions: AIInteractionLite[];
  };
  preferences: TrustPreferences;
}
```

Adding a new pillar is a 1-line addition to `habit_data` and a matching deriver twig in `derive-storage-transparency`.

## 4. Deterministic time anchor

```ts
export const TRUST_FIXTURE_NOW = "2026-08-12T14:30:00.000Z";
```

Same instant as automation + focus. Derivers that need `now: Date` accept it explicitly; defaults fall back to `new Date()` for production use.

## 5. Deriver contract

- `deriveTrustEmptyState(inputs, { post_destructive })` — 5-branch picker.
- `deriveDataOverview(inputs)` — flatten `(counts, storage)` into DATA_CATEGORIES-ordered rows.
- `deriveAIPermissionsView(inputs)` — permissions + reminders + default profile.
- `deriveMemoryTransparency(inputs, now)` — pruned memories + retention horizon.
- `deriveStorageTransparency(inputs)` — per-row StorageRecord + summary stat row.
- `deriveSecurityView(inputs, now)` — 90-day events + sessions + 2FA + suspicious-attempt count.
- `deriveExportPlan(inputs, strategy)` — 3 strategies (all / curated / minimal) mapping categories to formats.
- `deriveDeletionPlan(kind)` — one plan per `DeletionKind` with consequences, cooldown, and double-confirmation.
- `deriveTrustCenterHome(inputs)` — composing deriver for the hub page.

Every deriver exports `__testables.deriveXxx` so tests can reach into internals without coupling on private symbols.

## 6. Visual direction

- Calm, premium, secure — never celebratory.
- One elevated hero card above the fold: "Your data is yours."
- Eight section cards below, each with a Chip eyebrow + plain-language copy + interactive control.
- Destructive paths never use red alone — they use `warning` or `destructive` chip plus the consequence list with reversible/irreversible tags.
- Storage sizes are rounded words ("about 200 KB") — never raw bytes.

## 7. Anti-patterns (avoid these)

- **One-click anything destructive.** Full-account delete requires a typed-exact-match phrase.
- **Raw bytes anywhere.** Always round to "about X" labels.
- **Streaks or scores on memory count.** Always neutral language.
- **Legalese footnotes.** Replace with plain language per item.
- **Hiding memory.** Every row is owned by the user; no row is invisible.
- **Suggesting without confirmation.** Reminders are plain-language nudges, not enforcers.
- **Showing exports as dangerous.** The export section is the calmest surface — it is the user leaving on their terms.
- **Active audience defaults.** `private_only` is the only safe default; `team_shareable` is opt-in.

## 8. Empty-state variants

5 closed branches, picker covers the four paths plus a `danger_zone_exited` opt-in:

1. `hydration_pending` — storage record hasn't loaded yet
2. `first_signin` — total size across categories is zero
3. `lockstep_view` — local + cloud agree (no syncs pending)
4. `memory_full` — memories count >= visibility cap
5. `danger_zone_exited` — caller polled post-destructive-flow

CTA copy lives in `web/lib/trust/empty-copy.ts`. Each variant gets a one-line headline + a single CTA.

## 9. Confirmation phrase

`DELETION_CONFIRMATION_PHRASE = "I understand, delete forever"`

The confirm button is disabled until the user's input exactly matches this phrase. The phrase is short, deliberate, and intentionally irrevocable in spirit.

## 10. Cooldown + undo window

| Plan | Cooldown (hours) | Undo window (hours) | Double-confirm |
| --- | --- | --- | --- |
| single_item | 0 | 24 | No |
| category_wipe | 0 | 24 | No |
| ai_memory_clear | 0 | 24 | Yes |
| full_account | 24 | 24 | Yes |

Cooldowns prevent mistaken taps from being irreversible. Undo windows allow the user to change their mind before the action freezes.

## 11. Component parity

14 components in `web/components/trust/` (incl. shim and barrel):

- `_card.tsx` — local compound Card shim.
- `privacy-hero.tsx`, `privacy-home.tsx`, `privacy-empty-state.tsx` — the hub.
- `data-overview-card.tsx`, `storage-row.tsx` — the data ownership surface.
- `ai-permission-card.tsx`, `permission-toggle.tsx` — the AI controls surface.
- `memory-transparency-card.tsx`, `memory-row.tsx` — the memory transparency surface.
- `security-card.tsx`, `security-event-row.tsx`, `session-card.tsx` — the security surface.
- `connected-app-card.tsx` — third-party integrations.
- `export-card.tsx` — leave-with-data flow.
- `deletion-card.tsx` — danger zone.
- `index.ts` — barrel.

Tests: 9 files (1 factories + 7 deriver tests + 1 component smoke).

## 12. Math anchor catalog

- `BYTES_PER_WORD_ESTIMATE = 6` — used by `bytesToSizeLabel`.
- `BYTES_PER_RECORD_BASELINE = 256` — used by the storage deriver.
- `FREE_MEMORY_VISIBILITY_CAP = 200` — surfaced in the memory card footer.
- `SECURITY_EVENT_WINDOW_DAYS = 90` — security log horizon.
- `MEMORY_RETENTION_DAYS = 365` — fallback retention horizon.
- `DELETION_COOLDOWN_HOURS_MIN = 24`, `DELETION_COOLDOWN_HOURS_MAX = 72`.

## 13. Closed-set exhaustiveness

Every switch statement that exhausts `DataCategory`, `AIPermissionAction`, `StorageLocation`, `ExportFormat`, `SecurityEventKind`, `ConnectedAppScope`, `ConnectedAppStatus`, `DeletionKind`, `DeletionRing`, or `TrustEmptyVariant` carries a `const _exhaustive: never = variant` clause. When you add a member, TypeScript will surface the missing case at every switch.

## 14. Future-friendly

- **Audit log integration**: `security_events` already carries `(severity, occurred_at_iso, description, user_present)` — wire to a real backend by swapping `buildSampleTrustInputs()` for a server-driven adapter.
- **Encryption proof**: the `encrypted` flag is rendered without exposing algorithm details. Future hooks: post-quantum attestation, hardware roots of trust.
- **Right to be forgotten**: `deriveDeletionPlan("full_account")` already enforces 24h cool-down. A backend handler can use the cool-down to seed data-retention purges.
- **Consent versioning**: the `requires_double_confirmation` boolean captures the basic shape. Future hooks: versioned consent envelope stored alongside the cool-down token.

When extending, never bypass the closed set: add a member, update `types.ts`, the picker, the deriver, the copy table, the test factory, and this doc.
