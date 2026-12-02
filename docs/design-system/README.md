# Orovi Design System

> One unified design language for a calm, intelligent, premium AI operating system for life.

This directory is the canonical source of truth for every visual, motion,
and accessibility decision across Orovi. If a surface diverges from this
system, the surface is wrong, not the system.

---

## What's in this directory

| File                                | Audience                              | Purpose                                            |
| ----------------------------------- | ------------------------------------- | -------------------------------------------------- |
| `README.md`                         | All contributors, PMs, designers      | Entry guide, philosophy, audit debt                |
| `01-tokens.md`                      | UI engineers + designers              | Colors, typography, spacing, radius, breakpoints  |
| `02-components.md`                  | Feature engineers                     | Primitive catalogue, variant matrix, usage rules  |
| `03-motion-and-states.md`           | UI engineers + UX designers           | Animation language, microinteractions, loading    |
| `04-accessibility.md`               | All engineers + QA                    | WCAG AA checklist, focus contract, keyboard map   |

Pages in this directory are consumed **left-to-right by newcomer**:
`README → 01-tokens → 02-components → 03-motion-and-states → 04-accessibility`.
If you only read one page, read `01-tokens.md` — every other page assumes it.

---

## Philosophy

Orovi should feel **calm, intelligent, spacious, premium, effortless,
trustworthy**. Every interface should reduce cognitive load. Nothing
should feel busy. Nothing should exist without purpose.

### What that looks like

- **Mostly black and white.** The teal accent earns its place only on
  things the user interacts with — the primary button, active nav tab,
  streak fill, logomark dot. Surfaces stay pure-neutral so the accent
  feels intentional, never decorative.
- **One source of light.** A premium-private-space metaphor. Dark mode
  is the hero. Light mode is functional and consistent but receives a
  lighter polish pass.
- **Quiet motion.** Staggered fades and slides on entry (220ms total),
  slow ambient breath (6–18s) on focus surfaces, no spinners, no
  confetti. Reduced-motion users see no animation by prefixing
  `motion-safe:`.
- **Earned density.** Whitespace before borders. Reading rhythm before
  emphasis. Larger type before bold weight.
- **Decision before data.** Show the user the next step before the
  full table. Show the headline before the metric.

### How we differ from the references

We borrow patterns, not pixels:

- **Apple HIG** — spacing rhythm, 44dp touch targets, high-contrast
  focus rings, semantic colors carry meaning
- **Linear** — cursor-as-load, dense rows with quiet hierarchy,
  keyboard-first UX
- **Arc** — sidebar personality without clutter, contextual commands
- **Notion** — block compositions that scale without forcing
  templating
- **Stripe** — info density with grace, premium tables, decomposed
  metric rows
- **Vercel** — calm typography + restrained shadows, surface
  elevations used sparingly
- **Raycast** — universal keyboard ergonomics, command as primary
  affordance

---

## How to use this system

### Import discipline

```ts
// ✅ Always import primitives from the canonical barrel:
import { Button, Card, Field, Input } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

// ❌ Don't import from "./card" or hardcode `className="bg-card ..."`:
// import { Card } from "./card";
// <div className="bg-card p-6 rounded-xl">…</div>
```

Every primitive consumes Tailwind variables bound to CSS custom
properties defined in `web/app/globals.css`. Type-checked classes resolve
at runtime so a theme change is a `:root { --…: … }` line in CSS, never
a search-and-replace across 50 components.

### When to introduce a new primitive

Three tests, in order:

1. **Twice threshold.** Has the pattern appeared in 2+ distinct
   surfaces? If not, leave it local.
2. **Token discipline.** Can the primitive be expressed entirely
   through tokens (no hand-rolled Tailwind values)? If not, the
   tokens are the bug.
3. **WCAG AA.** Does it meet the focus, contrast, and reduced-motion
   contracts in `04-accessibility.md`? If not, the primitive is
   the bug.

If all three pass, propose a primitive to the design system owner with
usage examples from the seed surfaces.

### Classname integration

Every primitive accepts a `className` prop and merges it via
`web/lib/utils/cn.ts` (`clsx` + `tailwind-merge`). Consumers can
override `bg-background` with `bg-card` without ordering gymnastics —
last-class-wins within one `className`.

---

## Surface hierarchy

In order of "this is more important than that background":

| Level         | Use                                        | CSS hooks              |
| ------------- | ------------------------------------------ | ---------------------- |
| `bg-background` | App canvas                                | `--background`        |
| `bg-card`     | Panels, cards, list items                  | `--card` + `--shadow-1`|
| `bg-popover`  | Dropdowns, tooltips, command palette       | `--popover` + `--shadow-2`|
| modal/dialog  | Centered overlays                          | `--shadow-3`          |
| sheet/drawer  | Side modals                                | `--shadow-3`          |
| toast         | Floating notifications                    | `--shadow-3`          |

Use elevations sparingly. The first viewport should make elevation
invisible: only the focus element has a shadow.

---

## Current consistency audit (snapshot)

Vetted during this design-system pass. Future audits should append
entries to this section with date and surface.

| Area                            | Status      | Notes                                                                                  |
| ------------------------------- | ----------- | -------------------------------------------------------------------------------------- |
| Token system (colors, type, spacing) | Unified     | All Tailwind classes resolve to `globals.css` variables.                                |
| Motion contract                 | Unified     | All transitions gated `motion-safe:`; 6–18s ambient breaths; 200–320ms transitions.    |
| Focus rings                     | Unified     | `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2` baseline.   |
| Buttons                         | Unified     | `default / secondary / outline / ghost / destructive / link` variants, 4 sizes.        |
| Cards                           | NEAR-unified | One drift: `<MetricCard>` and `<StatCard>` both repeat `pb-2` on `CardHeader` + `pt-0` on `CardContent` for compact density. **Remediation**: extracted `<MetricTile>` for dense rows; `MetricCard`/`StatCard` keep the override (documented in `02-components.md`). |
| Metric/stat primitives          | PARTIAL     | `<MetricTile>` previously hand-rolled `bg-success/10 text-success` trend pills. **Remediation**: now consumes `<Badge variant="success|destructive|secondary">`. One audit item closed this pass. |
| Loading skeletons               | Unified     | Four variants (`Skeleton`, `SkeletonText`, `SkeletonListItem`, `SkeletonCard`) consume the same `shimmer` keyframe. |
| Empty states                    | Unified     | `<EmptyState>` + `<EmptyHero>` cover list-cell and page-level voids.                  |
| Error states                    | Unified     | `<ErrorState>` + `<ErrorBoundary>` + `<WidgetError>` + `<InlineError>` cover all envelopes. |
| Menu surfaces                   | Unified     | `<DropdownMenu>`, `<ContextMenu>`, `<Select>`, `<Combobox>` all use Radix primitives with a shared chevron + check affordance. |
| Command palette                 | Unified     | `<CommandPalette>` + `<Command>` consume `cmdk` with a single focus ring + `kbd` row rendering. |
| Sidebar / topbar / bottom-nav   | Unified     | `<NavItem>`, `<NavGroup>`, `<NavSection>`, `<ActiveIndicator>` share one focus + active state grammar. |
| Charts                          | PARTIAL     | `<Sparkline>`, `<MetricCard>` use `cool/warm/violet` token ring; `<TrendLineChart>`, `<ActivityBarChart>`, `<ComparisonChart>` use `hsl(var(--primary))`. Acceptable drift across chart families. |
| Buttons `size="md"` usage       | NONE        | Verified clean by clean typecheck (the variant matrix only exposes `sm`, `default`, `lg`, `icon`, so the project compiling means no live `size="md"` callsites). **Future-debt note**: if any `<Button>` instance is hand-tuned with `h-10` (bypassing the variant matrix), normalize to `size="default"`. |

If you find drift not listed here, document it the same way. The audit
is meant to be additive.

---

## What this document is NOT

- Not a marketing site reference. UI quality, not copy.
- Not a roadmap. `<MetricTile>` v2 etc. are not planned — the
  implementation is the documentation.
- Not a creative brief. Visual decisions are bounded by tokens.
- Not exhaustive. If a token isn't documented but exists in CSS,
  it still binds via Tailwind. Document as you go.

---

*Orovi design system — owned by the UI engineering team. Edits
require a brief in this README's PR description.*
