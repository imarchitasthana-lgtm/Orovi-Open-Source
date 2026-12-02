# 03 — Motion & States

> The animation language. Quiet, intentional, accessible.

Orovi moves like a premium desktop product, not a marketing site.
Every entry animation is short. Every ambient animation is slow.
Every interaction has a perceptible state.

---

## Core principle

> **Stagger on entry, breathe on idle, never both at once.**

A component is either entering (linear, 220ms total), idling
(ambient, 6–18s cycle), or reacting (instant, 150ms). No "always
animating" surfaces — they steal attention without informing.

---

## Durations

| Token | ms   | Use                                                         |
| ----- | ---- | ----------------------------------------------------------- |
| `fast` | 120ms| Cursor position changes, chip selection                   |
| `base` | 200ms| Color, opacity, simple transforms (hover, focus, complete) |
| `slow` | 320ms| Modal reveal, sheet slide-in                                |

Anything longer than `slow` is purely ambient — breath, drift,
shimmer. Anything shorter than `fast` is purely cursor — selection,
checkbox tick.

### Speed perception map

- 120ms: imperceptible → context flips without distraction
- 200ms: just-noticeable → user perceives causation without delay
- 320ms: akin to "the thing appeared" → only on heavy surfaces
- 6s+ : ambient → "there's something alive here" without eye-pull

Crossing 320ms on a UI element feels like a website. Crossing 6s
on idle feels like a desktop app.

---

## Curves

| Curve           | Value                          | Use                                       |
| --------------- | ------------------------------ | ----------------------------------------- |
| `standard`      | `cubic-bezier(0.4, 0, 0.2, 1)` | Color, opacity, simple transforms         |
| `emphasised`    | `cubic-bezier(0.2, 0, 0, 1)`   | Modal reveals, drawer slide-in, hero entry |

Avoid `linear` (soulless) and `ease-in-out` (corporate-spaced).
The two curves above cover 95% of the system.

---

## Keyframe inventory

| Keyframe             | Duration | Loops | Use                                         |
| -------------------- | -------- | ----- | ------------------------------------------- |
| `fade-in`            | 200ms    | no    | Quiet crossfades — alerts, banners          |
| `fade-out`           | 150ms    | no    | Closing dismissible surfaces                |
| `slide-up`           | 240ms    | no    | Card / list row entry (translate-Y 8px)     |
| `slide-down`         | 240ms    | no    | Dropdown entry (translate-Y -8px)           |
| `pulse`              | 1.2s     | yes   | Loading skeleton accent                     |
| `breathe`            | 6s       | yes   | Ambient AI orb, focus-mode ring             |
| `orovi-drift`        | 18s      | yes   | Hero aurora background drift                |
| `orovi-shimmer`      | 1.5s     | yes   | Premium skeleton loading                    |
| `accordion-down/up`  | 200ms    | no    | Accordion content reveal                    |

Always gate these with **Tailwind `motion-safe:`** in JSX so
reduced-motion users see no animation.

---

## Reduced motion contract

Orovi respects the OS-level reduced-motion preference. Every
animation that moves element position, opacity, or transform MUST
be prefixed `motion-safe:` or wrapped in a `motion-reduce:transform-none`
override.

```
✅ <div className="motion-safe:animate-slide-up">                          ← correct: gates animation; falls back to default opacity (visible)
✅ <span className="transition-colors duration-200">                       ← ok (color/none-position is safe)
❌ <div className="animate-slide-up">                                       ← runs under reduce (bad)
❌ <div className="motion-safe:animate-fade-in motion-reduce:opacity-0">   ← bug: gates animation + forces opacity 0 = invisible under reduce
```

Color and opacity changes **do** animate under reduced-motion (they
don't move position). Only position-changing animations gate.

### Why `motion-reduce:opacity-0` is the wrong pattern

A keyframe like `slide-up` starts at `opacity: 0`, but that opacity
only applies *inside* the active animation. With
`motion-safe:animate-slide-up`, the animation is suppressed under
reduced-motion — the element returns to its default `opacity: 1`
and renders visible. Appending `motion-reduce:opacity-0` then forces
the element to opacity 0 unconditionally under reduced-motion,
making it invisible. The correct contract is:
`motion-safe:animate-*` is sufficient on its own — no extra
`motion-reduce:opacity-*` override needed.

### Reduced-motion fallback table

| Animation        | Under reduced-motion                |
| ---------------- | ----------------------------------- |
| `slide-up` / `slide-down` | Instant reveal — no translate-Y           |
| `breathe`        | No opacity/scale; orb stays static  |
| `orovi-drift`    | Background stays static             |
| `shimmer`        | Static muted background, no sweep   |
| `pulse`          | Static tone                         |

---

## Microinteractions

### Hover

| Surface type    | Hover effect                                           |
| --------------- | ------------------------------------------------------ |
| Cards           | Border-tone lifts (`border-border/40 → border/60`); no translate on compact rows |
| Tiles (`MetricTile`)| `motion-safe:hover:-translate-y-0.5 hover:bg-card/60` |
| Buttons         | Background darkens (`bg-primary/90`)                  |
| Chips           | `@media (hover: hover)` only — touch surfaces skip    |
| Nav links       | `text-muted-foreground → text-foreground`              |

Hover never raises elevation. Cards stay at `shadow-elevation1`; the
border subtly warms instead. This signals interactivity without
making the viewport feel busy.

### Focus

Always visible. Always announced. The contract:

```
focus-visible:outline-none
focus-visible:ring-2
focus-visible:ring-ring
focus-visible:ring-offset-2
focus-visible:ring-offset-background
```

Form fields lower the ring offset to 0. Tabs use `<ActiveIndicator>`.
Modal first-focusable gets the ring automatically.

### Press

Buttons: `active:scale-[0.98]`, 150ms cubic-bezier(0.4, 0, 0.2, 1).
Cards/Tiles: no press feedback on dense rows; show press only on
single-action Cards (e.g. the journal-list cell).

### Success / completion

`<Toast>` slide-up + fade. Two-line message. Optional action chip
("Undo", "Open"). Auto-dismiss 4s.

For first-time creations (your first task, your first goal), use a
subtle inline `motion-safe:animate-fade-in` confirmation rather than
a toast. Confetti is forbidden.

### Deletion

Two-step pattern: confirmation `<Dialog>` → `<Toast>` with Undo.
Never silent destruction. The Undo chip remains clickable for 6
seconds.

### Loading

| Type                | Use                                                |
| ------------------- | -------------------------------------------------- |
| `<Skeleton>` family | First paint of any async-loaded surface            |
| `<Spinner>`         | Inline action feedback (submit, refresh)           |
| **Optimistic update**| Above-the-fold content locks immediately, settles async |
| `<Progress>` bar    | Long-running ops (≥1s expected duration)            |
| Streaming           | AI responses, AI summary, journal extraction       |

The rule: **Never block first paint with a spinner overlay.** If
the shape is known, render the skeleton; if it isn't, render a
placeholder with the page's air atmosphere and a quiet "Loading…"
caption.

### Drag & drop

Drag handles (`<GripVertical>` etc.) get a `cursor-grab`,
`active:cursor-grabbing`. Drop zones light up with `border-primary/70
+ bg-primary/10` on hover-with-dragable.

Drop animation: 200ms spring — element transitions from above the
list to its new position. No bolt-rebound.

### Searching

Search inputs (`<SearchInput>`, `<CommandPalette>` search bar)
render results as a list with 200ms fade-in per row (staggered with
40ms increments). Empty state shows "No results for X" — never a
spinner, even when the search is async.

### Typing

Inputs have an `transition-colors duration-150` border on focus,
not a 200ms transition — typing speed makes long color transitions
feel sticky. Caret blinks at the OS rate; never animate.

---

## Loading experience

### Skeleton taxonomy

- `<SkeletonText>` — 1–3 lines, no animation for reduced-motion
- `<SkeletonListItem>` — list-cell placeholder
- `<SkeletonCard>` — dashboard widget placeholder (respects header +
  content shape)
- `<Skeleton>` — rectangle, used for avatars, image prep areas

All four use the `shimmer` keyframe gated on `motion-safe:`. They
render the SHAPE of the eventual content, not a generic block —
that's why e.g. `<SkeletonCard>` shows a header band + content bands.

### Progressive content loading

Rule: surface content top-to-bottom as it lands.

```
[0ms]    Above-the-fold: skeleton
[400ms]  Skeleton → real content
[1.2s]   Below-the-fold: skeleton → real content
```

The fold's content lights up first. Below-the-fold renders in the
order it arrives, never all-at-once after the request resolves.

### Optimistic updates

| Action                  | Optimistic?  | Notes                                       |
| ----------------------- | ------------ | ------------------------------------------- |
| Toggle task complete    | yes          | Strike-through the label instantly          |
| Edit task title         | no           | Replace on server ack                       |
| Add task                | yes          | Drop-in at top of "Today" pile              |
| Journal entry save      | no           | Show "Saved" pill on server ack             |
| AI request              | streaming    | Cursor + streamed text; no skeleton         |
| Goal progress update    | yes          | Bar fills; settles on real completion %     |

If rollback is possible (toggle), include "Undo" in the success
toast. If rollback is expensive (delete), ask first.

### Streaming

AI and dynamic-text surfaces use token-by-token stream rendering.
The animation contract:

- Token color matches the final output color (no preview gray)
- A blinking caret exposes "still streaming"
- A smooth fade-out on stream complete (200ms)
- Reduced-motion: caret blinks at OS rate, no fade-out reveal

---

## State transitions

Every interactive surface has 5+ states. Map them explicitly:

| State             | Trigger                              | Animation                        |
| ----------------- | ------------------------------------ | -------------------------------- |
| rest              | Initial paint                        | static                           |
| hover             | cursor inside                        | 200ms color / border             |
| focus             | keyboard tab or click                | 200ms ring-in                    |
| pressed           | mousedown / keydown                  | 150ms scale 0.98                 |
| selected / active | state change (radio, tab)            | 200ms color + ring               |
| disabled          | logical or permission block          | opacity 50, no transitions       |
| loading           | pending async                        | spinner or skeleton              |
| success           | post-ack                             | 200ms color fade + (optional) slide-up |
| error             | failed operation                     | static color change, error message |

---

*Edits to motion require running the full test suite under
`prefers-reduced-motion` if available (Playwright config in
`web/playwright.config.ts` if present).*

*Last motion-language review: this design system pass.*
