# 01 — Design Tokens

> The single source of truth for every visual fact in Orovi.

Every Tailwind class resolves to a **CSS custom property** declared in
`web/app/globals.css` under `:root` (dark mode) and `[data-theme="light"]`
(light mode). JS-side mirror lives in `web/config/tokens.ts`. The CSS
file is **authoritative** — change CSS first, then mirror to TS.

**Update rule:** change in `globals.css`, then update `config/tokens.ts`,
then update this document. The mirror in `config/tokens.ts` is for
script/debug consumers; Tailwind classes never read it directly.

---

## Color system

### Brand philosophy

> Mostly black and white. Teal earns its place only on things the user
> interacts with.

Every color is bound via HSL so theme swapping is a variable change
without re-deriving each step on each element.

### Semantic palette (dark → light)

| Token                | Dark (HSL)         | Light (HSL)       | Use                                                |
| -------------------- | ------------------ | ----------------- | -------------------------------------------------- |
| `--background`       | `0 0% 7%`          | `0 0% 98%`        | App canvas                                         |
| `--foreground`       | `0 0% 95%`         | `0 0% 12%`        | Default text on background                         |
| `--card`             | `0 0% 10%`         | `0 0% 100%`       | Panels, cards, surfaces above canvas               |
| `--card-foreground`  | `0 0% 95%`         | `0 0% 12%`        | Default text on card                               |
| `--popover`          | `0 0% 12%`         | `0 0% 100%`       | Dropdowns, tooltips, command palette               |
| `--muted`            | `0 0% 15%`         | `0 0% 94%`        | Low-emphasis fill (chips, secondary buttons)       |
| `--muted-foreground` | `0 0% 62%`         | `0 0% 38%`        | Low-emphasis text (captions, helper text)          |
| `--border`           | `0 0% 17%`         | `0 0% 89%`        | Default border                                     |
| `--input`            | `0 0% 14%`         | `0 0% 93%`        | Form-control fill                                  |
| `--primary`          | `164 49% 58%`      | `162 78% 25%`     | Brand teal — used for actions & active states      |
| `--primary-foreground` | `0 0% 7%`        | `0 0% 100%`       | Text on filled primary                             |
| `--secondary`        | `0 0% 15%`         | `0 0% 94%`        | Secondary action fill (e.g. "Skip" button)         |
| `--accent`           | `0 0% 17%`         | `0 0% 92%`        | Hover/press surface                                |
| `--destructive`      | `4 60% 56%`        | `4 60% 46%`       | Destructive action (delete, overdue)               |
| `--success`          | `0 0% 55%`         | `0 0% 38%`        | Positive state (neutral gray, not green)          |
| `--warning`          | `36 50% 56%`       | `30 60% 40%`      | Upcoming deadline, attention                       |
| `--focus`            | `164 49% 58%`      | `162 78% 25%`     | Focus-mode ring (matches primary for now)          |
| `--ring`             | `164 49% 58%`      | `162 78% 25%`     | Focus ring (alias of primary)                      |

### Ambient color utilities

Three radial gradients are pre-defined in `globals.css` for hero/atmospheric
surfaces:

- `bg-atmosphere-warm` — peach/warm wash
- `bg-atmosphere-cool` — teal wash
- `bg-atmosphere-violet` — violet wash
- `bg-aurora` — combined cool + violet + warm

Use these only on hero/wash surfaces. They are decorative
(`pointer-events-none`) and never block content.

### Surface elevation surfaces

| Utility             | Use                                                  |
| ------------------- | ---------------------------------------------------- |
| `surface-premium`   | Soft card with faint inner highlight                 |
| `surface-premium-glow` | Premium card with a soft teal ring at the rim     |
| `ring-premium`      | Hairline ring (slightly lighter than `border`)       |
| `shimmer`           | Skeleton loading — uses `orovi-shimmer` keyframe     |

---

## Typography

### Scale

| Step  | Size           | Line height | Letter spacing  | Use                       |
| ----- | -------------- | ----------- | --------------- | ------------------------- |
| `2xs` | `0.6875rem`    | `1rem`      | `0.025em`       | Tiny badges, kbd rows     |
| `xs`  | `0.75rem`      | `1rem`      | —               | Captions, micro labels    |
| `sm`  | `0.875rem`     | `1.25rem`   | —               | Secondary text            |
| `base`| `1rem`         | `1.5rem`    | —               | Body text                 |
| `lg`  | `1.125rem`     | `1.75rem`   | —               | Section intro             |
| `xl`  | `1.25rem`      | `1.75rem`   | —               | Subheading                |
| `2xl` | `1.5rem`       | `2rem`      | —               | Card title                |
| `3xl` | `1.875rem`     | `2.25rem`   | —               | Section header            |
| `4xl` | `2.25rem`      | `2.5rem`    | —               | Page hero                 |
| `5xl` | `3rem`         | `1.1`       | `-0.02em`       | Auth hero                 |
| `6xl` | `3.75rem`      | `1.05`      | `-0.025em`      | Marketing hero            |
| `7xl` | `4.5rem`       | `1.02`      | `-0.03em`       | Marketing mega            |

### Vertical rhythm

- Use the line-height of the largest paragraph set on a panel as the
  baseline (e.g., `1.5rem` at `text-base`).
- Multi-line headings: opt for `tracking-tight` from `2xl` upward.
- Eyebrows (`text-xs uppercase tracking-[0.18em]`) repeat on every
  card/title pair. They anchor the hierarchy without competing with
  the headline.

### Font families

- `font-sans` (canonical): Inter → system-ui → SF Pro (Apple) → Segoe → Roboto
- `font-mono`: JetBrains Mono → ui-monospace

`font-display` is **not** defined. Pages that referenced it should
fall back to `font-sans` + manual `tracking-tight` + heavier weight.

---

## Spacing

Token: 8-point grid. Every margin, padding, and gap should snap to the
grid where possible.

| Token   | Value      | Use (examples)                            |
| ------- | ---------- | ---------------------------------------- |
| `0`     | `0`        | Reset                                    |
| `1`     | `0.25rem`  | Hairline (eyebrow text → gap)            |
| `2`     | `0.5rem`   | Tight stacking                            |
| `3`     | `0.75rem`  | Compact row gap (chips, dense lists)     |
| `4`     | `1rem`     | Standard row gap                          |
| `6`     | `1.5rem`   | Section gap                              |
| `8`     | `2rem`     | Card section gap                          |
| `10`    | `2.5rem`   | Card padding (large)                     |
| `12`    | `3rem`     | Hero top padding                          |
| `16`    | `4rem`     | Page section                              |
| `4.5`   | `1.125rem` | Custom — overlap-bridge gap             |
| `5.5`   | `1.375rem` | Custom — CardPadding with hairline     |
| `18`    | `4.5rem`   | Custom — hero bottom padding             |

### Stack primitive

`<Stack gap="xs|sm|md|lg|xl">` is the canonical vertical rhythm
container. Always prefer `Stack` over `space-y-*` because conditional
children (errors, banners) break `space-y-*` semantics.

| Gap prop | px value |
| -------- | -------- |
| `none`   | 0        |
| `xs`     | 4        |
| `sm`     | 12       |
| `md`     | 24       |
| `lg`     | 40       |
| `xl`     | 64       |

---

## Radius

| Token | Value              | Use                                      |
| ----- | ------------------ | ---------------------------------------- |
| `sm`  | `calc(--radius - 4px)` ≈ 10px | Inputs, chips, tight pills       |
| `md`  | `calc(--radius - 2px)` ≈ 12px | Default radius (cards, buttons)   |
| `lg`  | `var(--radius)` ≈ 14px       | Premium panels, hero cards        |
| full  | `9999px`           | Avatars, status pills, accent dots      |

`--radius` (root) is `0.875rem` (14px). All values flow from it so a
single root change moves the whole system.

---

## Elevation (box-shadow)

| Token       | Value (HSL)                                  | Use                         |
| ----------- | -------------------------------------------- | --------------------------- |
| `elevation1`| `0 1px 2px 0 hsl(0 0% 0% / .20), 0 1px 4px -1px hsl(0 0% 0% / .28)` | Default card surface        |
| `elevation2`| `0 4px 8px -2px ..., 0 4px 16px -4px ...`    | Popovers, tooltips          |
| `elevation3`| `0 8px 24px -4px ..., 0 16px 48px -8px ...`  | Modals, sheets, toasts      |
| `focus`     | `0 0 0 2px hsl(var(--background)), 0 0 0 4px hsl(var(--ring))` | Focus ring (visible on dark) |

Rule of thumb: if it has `shadow-elevation3`, it must earn it. Modal
and toast only. Everything else lives at `shadow-elevation1` or
`shadow-elevation2`.

Light mode shadows lighten proportionally — same shape, less density.

---

## Opacity & blur

| Property       | Value   | Use                                                |
| -------------- | ------- | -------------------------------------------------- |
| `--ring-offset` | 2px    | Distance from element to focus ring outer halo    |
| `backdrop-blur-md` (12px) | — | Translucent navbar / bottom-nav in dark mode       |
| `bg-background/85`           | — | Translucent navbar context                          |
| `motion-safe:breathe`         | 1 → 1.02 opacity & scale | Ambient focus pulse (6s)        |

**Opacity rule:** use foreground/10, /20, /30 tokens (e.g.
`bg-card-foreground/5`) instead of arbitrary `opacity-N`.
Avoid `opacity-50` for disabled states — use `disabled:opacity-50`
plus the actual disabled-restriction (`pointer-events-none`).

---

## Borders

| Token       | Value                       | Use                                  |
| ----------- | --------------------------- | ------------------------------------ |
| `border`    | `1px solid hsl(var(--border))` | All default borders               |
| `border-input` | `1px solid hsl(var(--input))` | Form-control borders (subtly darker) |
| `border-border/40` | `40% alpha`            | Soft dividers in dense rows          |

Solid 1px borders are the only border style Orovi uses. Avoid dotted,
dashed, or gradient borders.

---

## Animation durations & curves

| Duration token | ms    | Use                                          |
| -------------- | ----- | -------------------------------------------- |
| `fast`         | 120   | Cursor/chip selection                       |
| `base`         | 200   | Hover, focus, color transitions             |
| `slow`         | 320   | Modal/sheet reveal                          |

| Curve token     | Value                         | Use                                 |
| --------------- | ----------------------------- | ----------------------------------- |
| `standard`      | `cubic-bezier(0.4, 0, 0.2, 1)` | Color, opacity, simple transforms  |
| `emphasised`    | `cubic-bezier(0.2, 0, 0, 1)`   | Modal reveals, drawer slide-in     |

### Keyframes

| Keyframe             | Use                                       |
| -------------------- | ----------------------------------------- |
| `accordion-down/up`  | Accordion content reveal                  |
| `fade-in/out`        | Quiet crossfades (alerts, banners)        |
| `slide-up/down`      | Staggered entry (cards, list rows, hero)  |
| `pulse`              | Loading skeleton accent                   |
| `breathe`            | Ambient AI orb, focus-mode ring (6s)      |
| `orovi-drift`        | Hero aurora background drift (18s)        |
| `orovi-shimmer`      | Premium loading skeleton                  |

**Always prefix with `motion-safe:`** to respect reduced-motion.

---

## Icon sizing

| Size | px     | Use                                       |
| ---- | ------ | ----------------------------------------- |
| `h-3 w-3`     | 12 | Inline with caption text                 |
| `h-3.5 w-3.5` | 14 | Eyebrow chip icon                        |
| `h-4 w-4`     | 16 | Default button icon, nav icon           |
| `h-5 w-5`     | 20 | Card icon row                            |
| `h-6 w-6`     | 24 | Hero icon, centerpiece                   |

Icons are stroked at `1.5px` by default in `lucide-react`. Don't
override stroke width per icon — uniformity IS the design.

---

## Breakpoint ladder

`md === 1024px` because Orovi's primary design target is the Lenovo
TB-8505F tablet landscape (1280×800). Phones collapse into the
default `<640px` viewport and pick up the mobile treatment.

| Breakpoint       | Min-width  | Layout behavior                              |
| ---------------- | ---------- | -------------------------------------------- |
| (default)        | `0`        | Single-column stack, mobile chrome           |
| `sm`             | `640px`    | Two-column dashboards fit                    |
| `md`             | `1024px`   | Tablet expanded — sidebar visible           |
| `lg`             | `1280px`   | Tablet max — full primary navigation        |
| `xl`             | `1440px`   | Desktop wide — 3-column dashboards           |
| `2xl` (optional) | `1536px`   | Ultra-wide — extra breathing room            |

There is **no `sm:` jump in critical utility classes** because tablet
IS the design target. Phones default into single-column flows; only
the `<BottomNav>` surfaces there.

---

## Focus rings

Single contract everywhere:

```
focus-visible:outline-none
focus-visible:ring-2
focus-visible:ring-ring
focus-visible:ring-offset-2
focus-visible:ring-offset-background
```

Per-primitive exceptions:

- Tabs use the active indicator ring (`<ActiveIndicator>`)
- Form fields lower the offset to `0` so the ring sits flush against
  the input border
- Modals focus-trap internally; focus-ring is on the first focusable
  child only

---

## Closing note on tokens

If a token isn't here but exists in CSS, it still binds. Document as
you use, never refactor a usage to bypass the system. Bypass drift is
the whole reason this document exists.

---

*Update rule: edit `globals.css` first, then mirror to
`config/tokens.ts`, then update this document.*
