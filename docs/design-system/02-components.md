# 02 — Components

> The primitive catalogue. Every reusable surface in Orovi.

Orovi ships **67 UI primitives** organized in `web/components/ui/`.
Import from `@/components/ui` exclusively — never from a sub-path.
This document catalogues the contract for each, the variant matrix,
and the usage rule (when to pick which).

---

## Buttons

`<Button>` is the workhorse. Five variants, four sizes, two structural
modes.

### Variant matrix

| Variant       | Use                                                |
| ------------- | -------------------------------------------------- |
| `default`     | Primary action only. One per viewport where possible. |
| `secondary`   | App-default labels (chips, secondary actions).    |
| `outline`     | Tertiary action; less emphasis than `default`.     |
| `ghost`       | Skips/clears/quiet actions. No background fill.    |
| `destructive` | Delete, archive, irreversible. Two-step safety.    |
| `link`        | Inline link styled as a button.                    |

### Size matrix

| Size        | Height | Use                                          |
| ----------- | ------ | -------------------------------------------- |
| `sm`        | 36px   | Desktop follow-actions only (not touch).     |
| `default`   | 44px   | Default for every action. 44dp touch target  |
| `lg`        | 48px   | Marketing/hero CTAs only                     |
| `icon`      | 44px   | Icon-only button. **Requires `iconLabel` or `aria-label`** |

Orovi's tablet baseline (`md`) requires ≥44dp touch targets. Anything
smaller violates the touch contract in `04-accessibility.md`.

### States

- Hover: 90% opacity (`bg-primary/90`) with a 150ms `ease-out` fade.
- Press: 80% opacity + `active:scale-[0.98]`, 150ms.
- Disabled: 50% opacity + `disabled:pointer-events-none`.
- Loading: spinner replaces the icon via `<Loader2 className="animate-spin" />`,
  text remains. The button is auto-disabled during loading.
- Focused: ring + offset. See focus contract.
- Icon-only: lint will warn in dev console if `iconLabel`/`aria-label`
  is missing.

### Rules

- One primary button per viewport section. Two primaries = no primary.
- If a footer holds both Commit and Cancel, Commit is `default` and
  Cancel is `ghost` (never `outline`).
- Destructive actions (`DestructiveButton`) need a confirmation step
  in the page, not just the button.

---

## Cards

`<Card>` is a single shell with named slot parts. Composition, not
configuration.

### Slot parts

- `CardHeader` — top slot
- `CardTitle` — heading inside the header
- `CardDescription` — supporting copy under the title
- `CardContent` — body
- `CardFooter` — bottom slot (right-aligned actions)
- `CardAction` — top-right corner slot (kebab, dismiss)

### Density

| Variant            | Padding                | Shadow                | Use                              |
| ------------------ | ---------------------- | --------------------- | -------------------------------- |
| `panel` (default)  | `p-6`                  | `shadow-elevation1`   | App-level cards, list cells      |
| `compact`          | `p-4`                  | `shadow-elevation1`   | Dense rows, settings cells       |
| `panel-elevated`   | `p-6`                  | `shadow-elevation3`   | Modals, premium heroes, drawers  |

### Card-family composites

Three pre-composed Card wrappers for the dashboard widget surface:

- `<StatCard>` — large numeric value + optional badge + footer slot.
  Defaults to `panel`, with `pb-2` on Header and `pt-0` on Content.
- `<MetricCard>` — like `<StatCard>` but with direction + delta %
  indicator (icon + badge clone of `<Badge variant="success|destructive">`).
- `<MetricTile>` — quiet tile for dense grids (5-column SmartMetrics).
  Different surface (`bg-card/40`), `min-h-[120px]`, `text-2xl` value,
  eyebrow matching the page hero (`text-[11px] tracking-[0.18em]`).

Pattern note: `<MetricCard>` and `<StatCard>` repeat the `pb-2 + pt-0`
override to suppress the default `p-6` Card padding between header
and content. This is the canonical "compact-card" idiom. If you have
a third use case, propose a `density="compact"` prop on `Card`
instead of repeating the override.

### Rules

- One Card per concept. Cards nest only with explicit reason (e.g.
  a settings group within a settings page).
- Never put a `<Button variant="default">` inside a `<CardFooter>` —
  footer reads "this card is intentionally closeable" otherwise.
- The premium feature carousel `<HeroStat>` uses a separate surface
  (`surface-premium-glow`) — do not reuse it as a regular Card.

---

## Inputs

`<Field>` wraps `<Input>` / `<Textarea>` / `<Select>` with label,
description, and error conventions.

### Field anatomy

```
<Field
  id="email"
  label="Email"
  description="The address you used when your Orovi account was created."
  error="Invalid format"
  control={<Input … />}
/>
```

The `<Field>` primitive wires:

- `htmlFor` on the label
- `aria-describedby` (id-description / id-error) on the control slot
- Error suppresses the description so screen readers don't read both

### Validation rules

- Errors are dismissible (clear via close action) — never stick on
  success.
- Inline help goes in `description`, not in the label.
- Required fields show a `*` glyph in the label slot, not the
  description slot.
- `aria-invalid="true"` on the control is the only screen-reader
  marker for error state. Color alone never conveys error.

### Inputs that aren't `<Field>`

- `<Checkbox>` and `<RadioGroup>` have their own card-style variants
  inside the family (used heavily in onboarding).
- `<Switch>` is a compact binary that does its own label association
  via `aria-labelledby`.

---

## Badges

`<Badge>` is the canonical pill. Semantically named variants:

| Variant       | Use                                                |
| ------------- | -------------------------------------------------- |
| `default`     | Brand teal (`bg-primary/15` + `text-primary`).     |
| `secondary`   | App-default chips, neutral status.                |
| `outline`     | Low-emphasis, dense layouts.                     |
| `success`     | Completed task, on-track focus.                  |
| `warning`     | Upcoming deadline, attention.                    |
| `destructive` | Failure, overdue, error.                        |
| `focus`       | Orovi focus-mode accent.                          |

### Stat-card trend pills

Hand-rolled trend pills (`bg-success/10` etc.) are forbidden on
`<MetricCard>` / `<MetricTile>`. Always consume the `<Badge>` variant
matrix — future renames flow through once.

---

## Menu surfaces

Radix-backed primitives share a contract:

| Primitive          | Trigger                 | Items use       |
| ------------------ | ----------------------- | --------------- |
| `<DropdownMenu>`   | Button or kebab         | `<DropdownMenuItem>` |
| `<ContextMenu>`    | Right-click / long press| `<ContextMenuItem>` |
| `<Select>`         | Form control            | `<SelectItem>` |
| `<Combobox>`       | Searchable form control | `<Command>` list |

Item affordances are identical: leading icon, label, optional
description, optional shortcut chip on the right, chevron on
hover.

---

## Command palette

`<CommandPalette>` (modal) + `<Command>` (Radix cmdk list). The
single entry point for keyboard-first commands. Ctrl/Cmd + K to
open.

Sections inside the palette:

1. Recent (top, when empty)
2. Quick actions (settings, new task, etc.)
3. Pinned (per-user, persisted to localStorage)
4. Search results (tier-grouped by category)
5. Empty state ("No results" with retry hint)

The palette must respect the focus contract: 100ms fade-in on open,
150ms fade-out on close, focus trap with restore-on-close.

---

## Tabs / segmented control

`<Tabs>` (Radix tab primitives) for content tabs. `<SegmentedControl>`
for in-place segmentation (like view switchers).

| Primitive             | Use                                  |
| --------------------- | ------------------------------------ |
| `<Tabs>`              | Persistent content surface with URL state |
| `<SegmentedControl>` | View switcher, no URL state          |

Both share:

- Active indicator: `<ActiveIndicator>` underline (tabs) or pill
  (segmented).
- Focus ring: standard.
- Tab order: `[Tab]` key inserts/cycles in `Insert` direction.

---

## Tooltips

`<Tooltip>` wraps Radix tooltip primitive. Always provide:

- `content`: the meaningful text
- `side`: top/bottom/left/right (default top)
- `delayDuration`: 200ms default; reduce to 100ms for frequently
  encountered affordances

Avoid tooltips on touch-only surfaces (they don't fire). Use
`<InlineError>` or visible description text instead.

---

## Toast notifications

`<Toaster>` (provider) + `toast()` helper. Default behavior:

- Position: bottom-right
- Duration: 4s success, 6s error, no auto-dismiss on warning/info
  with `requireInteraction: true`
- Animation: slide-up + fade
- Action chips permitted inline

`<ToastHelpers>` exports convenience wrappers: `successToast`,
`errorToast`, `infoToast`, `warningToast`. Use these — never
construct toasts inline.

---

## Dialogs / sheets / drawer

Three modal surfaces for three different densities of focus:

| Surface     | Use                                          |
| ----------- | -------------------------------------------- |
| `<Dialog>`  | Centered overlay — confirmation, form, brief detail |
| `<Sheet>`   | Right-edge slide-in — settings detail, filter |
| `<Drawer>`  | Bottom slide-in — mobile-first                |

All three must:

- Trap focus
- Restore focus to the trigger on close
- Block scroll on `body` while open
- `Esc` closes immediately

---

## Skeletons

Four primitive shapes:

- `<Skeleton>` — generic rectangle (height + width via className)
- `<SkeletonText>` — text placeholder, 1-3 lines
- `<SkeletonListItem>` — list row, 48px tall by default
- `<SkeletonCard>` — card placeholder, p-6 with header + content shape

All use the canonical `shimmer` keyframe (data state: `loading`).
Reduced-motion users see no shimmer — the placeholder just sits there.

**Loading rule:** if a screen's first paint is async, it shows a
skeleton-shaped version of itself, never a spinner-overlay.

---

## Empty states

- `<EmptyState>` — list-cell empty (compact)
- `<EmptyHero>` — page-level empty (has atmospheric background)

Both consume `lucide-react` illustration rules: thin outline icons
in `text-muted-foreground`, never decorative photos.

### Empty states must teach

Example: "No tasks yet. Add one — or import from Todoist." rather
than just "No tasks." Every empty state offers a one-click path to
leave the empty.

---

## Charts

Charts share `hsl(var(--primary))` by default. Tone variants allowed:

| Tone     | Use                                            |
| -------- | ---------------------------------------------- |
| `cool`   | Time series, habit streaks, baseline           |
| `warm`   | Upcoming deadlines, attention                  |
| `violet` | Insight panels, dual-metric comparison         |

Spark lines (`<Sparkline>`) consume the same tone variant directly.
Larger charts go through `<TrendLineChart>`, `<ActivityBarChart>`, or
`<ComparisonChart>` and use the matching color family.

---

## Rules for adding a primitive

Three tests, in order, from `README.md`:

1. **Twice threshold** — pattern appeared in 2+ distinct surfaces
2. **Token discipline** — expressible entirely through tokens
3. **WCAG AA** — focus, contrast, reduced-motion pass

If all three pass, propose a primitive. The design system owner
keeps the catalogue tight: 67 is a target, not a max.

---

*Edits require linking the primitive to a primitive or composite that
already uses it. New primitives that aren't used within one cycle get
de-orphaned.*
