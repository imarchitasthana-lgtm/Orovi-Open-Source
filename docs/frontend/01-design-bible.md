# 01 — Design Bible

The non-negotiable rules every component, page, and feature must follow. Bending a rule requires writing an ADR (`07-decisions.md`) first; no silent drift.

## 1. Token strategy

Every visual fact flows through a CSS custom property declared in `web/app/globals.css`. Tailwind utilities (`bg-background`, `text-foreground`, `border-border`, `text-success`, …) resolve to those custom properties at runtime. A new theme is a `:root` re-write, not a 50-component refactor.

The default theme is **dark** (Phase 1.2). The `[data-theme="light"]` and `[data-theme="hc"]` blocks are declared now so enabling either is a one-line class swap, not a re-design.

## 2. Typography

- Sans: `Inter` via `next/font` (variable `--font-sans`).
- Mono: `JetBrains Mono` (variable `--font-mono`) for code, numerics, model IDs.
- Sizing follows a 1.125 ratio scale. Exact token map lives in `web/tailwind.config.ts` under `theme.extend.fontSize`.

| Name | Size | Line height | Use |
| --- | --- | --- | --- |
| `text-2xs` | 0.6875 rem | 1 rem | Captions, metadata |
| `text-xs` | 0.75 rem | 1 rem | Badges, timestamps |
| `text-sm` | 0.875 rem | 1.25 rem | Body secondary, labels |
| `text-base` | 1 rem | 1.5 rem | Body primary (tablet baseline) |
| `text-lg` | 1.125 rem | 1.75 rem | Card titles |
| `text-xl` | 1.25 rem | 1.75 rem | Section headings |
| `text-2xl` | 1.5 rem | 2 rem | Page subheadings |
| `text-3xl` | 1.875 rem | 2.25 rem | Page titles |
| `text-4xl` | 2.25 rem | 2.5 rem | Hero metrics |
| `text-5xl` | 3 rem | 1.1 | Large hero values |

- Hierarchy goes **through size first, color second**. Same-weight siblings at different sizes communicate importance; everything else competes for attention.
- Numerals use `font-variant-numeric: tabular-nums` (`numeric` Tailwind utility) inside dashboards where columns align.

## 3. Color

Role tokens, not hex values. Components import `bg-card`, `text-muted-foreground`, `border-destructive`. Raw hex is forbidden. The canonical values live in `web/app/globals.css` and are bound to Tailwind in `web/tailwind.config.ts`.

| Role | Dark value | Light value | Use |
| --- | --- | --- | --- |
| `background` | `222 47% 7%` | `0 0% 100%` | Page background |
| `foreground` | `213 31% 91%` | `222 47% 11%` | Primary text |
| `muted` | `223 20% 14%` | `210 40% 96%` | Secondary surfaces |
| `muted-foreground` | `218 11% 65%` | `215 16% 47%` | Secondary text |
| `card` | `222 47% 9%` | `0 0% 100%` | Card background |
| `popover` | `222 47% 11%` | `0 0% 100%` | Popover / dialog surface |
| `border` | `216 34% 17%` | `214 32% 91%` | Borders and dividers |
| `primary` | `217 91% 60%` | `217 91% 60%` | Primary actions |
| `secondary` | `222 47% 14%` | `210 40% 96%` | Chrome / surfaces |
| `accent` | `216 34% 17%` | `210 40% 96%` | Hover / active surfaces |
| `destructive` | `0 63% 50%` | `0 84% 60%` | Errors, destructive actions |
| `success` | `142 76% 36%` | `142 76% 36%` | Completed, on-track |
| `warning` | `38 92% 50%` | `38 92% 50%` | Attention required |
| `focus` | `263 70% 60%` | `263 70% 50%` | Focus mode / AI accent |
| `ring` | `217 91% 60%` | `217 91% 60%` | Focus ring |

Contrast satisfies WCAG AA at every role / theme combination. High-contrast is its own theme (`[data-theme="hc"]`) so a user with `prefers-contrast: more` rises above AA without crowding the regular layouts.

## 4. Spacing

A 4-dp base unit; the canonical scale is 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 80. **Never** use `space-y-9` or arbitrary `mt-[13px]`. The `Stack` and `Inline` layout primitives enforce this through typed props.

| Token | Value | Common use |
| --- | --- | --- |
| `0` | 0 px | Collapsed gap |
| `1` | 4 px | Tight alignment |
| `2` | 8 px | Inline icon + text |
| `3` | 12 px | Compact card padding |
| `4` | 16 px | Default gap / padding |
| `5` | 20 px | Section micro gaps |
| `6` | 24 px | Card section gaps |
| `8` | 32 px | Section padding |
| `10` | 40 px | Page section spacing |
| `12` | 48 px | Large section spacing |
| `16` | 64 px | Hero section spacing |
| `20` | 80 px | Landing page spacing |

## 5. Radius, elevation, shadow

- Radius: `lg = 0.625rem`; derived to `md` and `sm` automatically. Cards use `rounded-lg`; modals use `rounded-lg`; tags use `rounded-full`.
- Elevation has exactly three steps. The values live in CSS variables `--shadow-1`, `--shadow-2`, `--shadow-3`.

| Token | Elevation | Use |
| --- | --- | --- |
| `shadow-elevation1` | 1 dp | Cards, list rows |
| `shadow-elevation2` | 2 dp | Popovers, dropdowns, toasts |
| `shadow-elevation3` | 3 dp | Modals, sheets, drawers |

- Touch targets: ≥ 44 dp everywhere. Buttons, list items, switches, radios, checkboxes.

## 6. Motion

| Name | When | Duration | Easing |
| --- | --- | --- | --- |
| `fade-in` / `fade-out` | Cross-route, modal open/close | 200 / 150 ms | `cubic-bezier(0.4, 0, 0.2, 1)` |
| `slide-up` / `slide-down` | Modal entrance; toast entrance | 240 ms | same |
| `pulse` | Skeleton loading | 1200 ms | `cubic-bezier(0.4, 0, 0.6, 1)` |
| `slide-left` (CSS data-* for sheet) | Panel open/close | 200 ms | same |

The JS-side mirror of durations and easings lives in `web/config/tokens.ts`:

| Token | Value |
| --- | --- |
| `durations.fast` | 120 ms |
| `durations.base` | 200 ms |
| `durations.slow` | 320 ms |
| `easings.standard` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| `easings.emphasised` | `cubic-bezier(0.2, 0, 0, 1)` |

**Bouncing springs, custom easing, and 3D transforms are forbidden** unless a future ADR explicitly approves them. Animation budget on a route transition: ≤ 300 ms; anything longer is a smell.

`prefers-reduced-motion: reduce` collapses every transition to 0.01ms via the global CSS utility. We do **not** re-implement reduced-motion per component — the layer handles it everywhere.

## 7. Empty / loading / error states

Every list MUST ship all three:

- **Empty**: a `<EmptyState>` with title + body + a single primary action. Never "0 results" with no next step.
- **Loading**: skeleton placeholders that match the layout of the real content. Never `Loading…` text alone. Single-page fallback uses `<LoadingState>`.
- **Error**: `<ErrorState>` for whole-screen failures; `<InlineError>` for field-level. Both surface a stable `code` (when known) so the user can quote it.

The `EmptyState` icons are Lucide; pick the smallest sensible metafor (e.g. `BookOpen` for a reading list). Never decorative emoji.

## 8. Accessibility — keyboard, screen reader, focus

Every interactive surface MUST:

- Reveal itself on focus with **`outline: 2px solid hsl(var(--ring))`** and **`outline-offset: 2px`**. The global `*:focus-visible` rule enforces this; do not override it without an ADR.
- Have a visible `aria-label` when the affordance is icon-only. The `<Button>` primitive prints a dev-mode console warning when `size="icon"` lacks a label.
- Use semantic HTML. `<button>` for actions, `<a>` (or Next `<Link>`) for navigation. A "card" that opens detail MUST be a `<Link>` wrapping its content, not an `<div onClick>`.
- Pass through `Tab` / `Shift+Tab` without trapping. Modals use Radix's focus trap; this is automatic.
- Honor `prefers-contrast: more` (we route it to the `hc` theme).
- Honor `prefers-reduced-motion: reduce` (see § 6).

## 9. Forms and inputs

- `<Label>` must bind via Radix `control` or an explicit `htmlFor`/`id`. Never an unclickable label.
- Field errors render via `<InlineError>` below the control; the control itself sets `aria-invalid="true"` and `aria-describedby="<id>-error"`.
- Submit buttons disable while busy and show the `<Loader2>` spinner; the parent form gets `aria-busy="true"`.
- Validation runs via Zod schemas shared with the route layer. The hub's `validation_error` envelope shape (`details[]`) is mapped to per-field errors by the Zod-driven form primitive (Phase 1.3).

## 10. Iconography

Icons from `lucide-react`. Stroke width 2 (default) unless the parent is a touch target ≥ 44 dp, in which case 2.25 stays consistent with the OS HIG. Never mix two icon libraries.

## 11. Imagery & assets

Supabase Storage URLs only. The Next image config in `next.config.ts` whitelists `*.supabase.co`. Anything else is dropped by the loader before reaching the bundle.

## 12. Copy

- Voice is calm, never urgent.
- Time references timezones (`America/New_York`).
- Errors quote a stable `code`; the user-facing string starts with what to do, not what went wrong. *"Please sign in again"* outranks *"Your session has expired."*
- Celebration copy is reserved for milestones (completed daily plan, finished a book). Routine saves do not call attention to themselves.

## 13. Privacy UX principles

Trust is a design feature, not a legal afterthought. Every privacy surface
follows these rules:

- **Explain before asking**. Every permission, data collection, or memory
  setting tells the user why it exists and what value it provides before
  the toggle is shown.
- **No hidden memory**. Anything the AI remembers must be viewable,
  editable, and deletable by the user from a single place (the AI Memory
  Center).
- **Consequence clarity**. Destructive actions state exactly what is
  removed, whether it can be recovered, and what the AI will no longer
  know.
- **One-click control**. Disable AI memory, incognito mode, and temporary
  chat are reachable in fewer than two clicks from any AI surface.
- **Plain language first**. Legal links are available, but the primary
  copy is conversational and avoids jargon.
- **Transparent AI**. Whenever the AI uses context, the interface can
  optionally reveal which sources contributed to the response.

## 14. Data Ownership UX

The Data Ownership Center follows the same transparency-first philosophy as
the Trust & Privacy Center. Its purpose is to prove, in one screen, that the
user owns every piece of data Orovi stores.

### 14.1 Principles

- **Ownership is explicit**. The page opens with the statement "You own your
  information" and explains that Orovi is only a steward.
- **Storage is transparent**. Every category shows its current storage location
  (`local`, `cloud`, `local_and_cloud`, `not_stored`, `device_only`), what
  that means, and which options are supported.
- **No false promises**. If a category only supports one location, the control
  is disabled rather than pretending the user can change it.
- **Action is adjacent**. Export and delete are available directly on each row,
  so the user never has to hunt for controls.
- **AI memory is data too**. Memories are listed as a category with the same
  export/delete/move rights as any other data.

### 14.2 Per-category row

Each row contains:

- Icon and label for the data category.
- A plain-language description of what it contains.
- Current location badge with icon.
- Item count and size when available.
- A location selector limited to supported locations.
- Export and Delete actions.

Rows are grouped in a single list under "Where your data lives" to avoid
fragmenting the mental model.
