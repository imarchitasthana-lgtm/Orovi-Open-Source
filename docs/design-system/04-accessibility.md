# 04 — Accessibility

> WCAG AA or better. Never sacrifice accessibility for aesthetics.

Orovi targets **WCAG 2.1 AA** as the floor. Specific surfaces
(modals, AI Home, settings) target **AAA** where it doesn't cost
visual quality. This document is the contract every contributor
holds themselves to.

---

## Levels we hold ourselves to

| WCAG Level  | What it means for Orovi                                  |
| ----------- | -------------------------------------------------------- |
| **A**       | Required. The product ships with this.                   |
| **AA**      | **Required.** Default contract across the entire app.    |
| **AAA**     | Targeted for high-stakes surfaces (settings, AI Home). |

For each AA criterion below, Orovi's commitment is documented with
the consuming primitive(s).

---

## Color contrast

| Element                         | Min ratio  | Token                |
| ------------------------------- | ---------- | -------------------- |
| Body text on `bg-background`    | 7:1 (AAA)  | `text-foreground` (95% lightness) on 7% lightness |
| Body text on `bg-card`          | 7:1 (AAA)  | `text-foreground` on `bg-card` |
| Muted text on `bg-background`   | 4.5:1 (AA) | `text-muted-foreground` (62% lightness) |
| Primary text contrast           | 4.5:1 (AA) | in dark mode, primary is light teal (164 49% 58%) on dark surface |
| Primary text contrast (light)   | 4.5:1 (AA) | in light mode, primary is deep teal (162 78% 25%) on near-white |
| Form input borders              | 3:1 (AA)   | `border-input` (slightly darker than `border`) |
| Focus ring                      | 3:1 (AA)   | `ring-ring` ≥ 4px stroke |

**Color blindness:** never convey state with color alone. Every
state has an icon, label, or shape complement. The trend `<Badge>`
in `<MetricTile>` pairs color with `<TrendingUp>` / `<TrendingDown>`
icons. `<Badge variant="destructive">` carries an error icon when
state is unrecoverable.

### Verification rule

After any color or background change, drop to a checker:

```
Chrome devtools > Rendering > "Emulate vision deficiencies":
  → Achromatopsia      — confirm shape/icon carry the meaning
  → Deuteranopia       — confirm green/red swap is still legible
  → Contrast mode (-)  — confirm highlights don't merge
```

---

## Focus & keyboard

### Focus contract (single rule)

Across the entire app:

```
focus-visible:outline-none
focus-visible:ring-2
focus-visible:ring-ring
focus-visible:ring-offset-2
focus-visible:ring-offset-background
```

The visible-focus ring is **always present** for keyboard users.
Mouse users see no ring (`:focus-visible` only). This is the
baseline — exceptions must be documented per-primitive.

### Per-primitive keyboard contracts

| Primitive             | Keyboard contract                                    |
| --------------------- | ---------------------------------------------------- |
| `<Button>`            | `Enter` or `Space` fires; `Tab` moves in/out         |
| `<Tabs>`              | `←/→/↑/↓` move active; `Home/End` jump to first/last |
| `<RadioGroup>`        | `←/→/↑/↓` cycle; `Space` selects                     |
| `<CommandPalette>`    | `Cmd/Ctrl+K` opens; `Esc` closes; `↑/↓` navigate; `Enter` activates |
| `<Dialog>` / `<Sheet>`| Initial focus = first focusable; `Esc` closes; focus restored to trigger |
| `<DropdownMenu>`      | `↓` opens & first item; `↑/↓` cycles; `Enter` activates |
| `<Select>`            | `<select>` semantics via Radix; native `Space`/arrows work |
| `<Slider>`            | `←/→` ±1 step; `Shift+←/→` ±big step; `Home/End` jumps |
| `<Pagination>`        | `←/→` move pages; `Page Up/Down` jumps 5             |
| `<Tabs>` segmented    | `Tab` into widget, then `←/→` cycles                 |
| `<Accordion>`         | `Enter/Space` expand; `Tab` to next header           |

### Skip-links & landmarks

- `<SkipLink>` is the first interactive element in every authenticated
  layout, route to `#orovi-main`.
- The app uses semantic landmarks: `<header>`, `<nav>`, `<main>`,
  `<aside>`, `<footer>`. `<Sidebar>` is `<nav aria-label="Primary">`;
  `<Topbar>` is `<header>`; `<BottomNav>` is `<nav aria-label="Primary">`.

### Focus traps

Modals, sheets, drawers, command palette, and the AI composer trap
focus while open. Focus restoration on close is mandatory.

---

## Reduced motion

| State          | Behavior                                             |
| -------------- | ---------------------------------------------------- |
| Position transforms (translate, scale, rotate) | disabled — instant reveal     |
| Opacity fades  | capped at 200ms (no longer than static-knock renders)|
| Color transitions | unchanged                                         |
| Pulse / breathe / shimmer | static, no cycle                      |
| Hero aurora drift | static background                                 |

The contract is enforced at the JSX layer (every animation class
gated with `motion-safe:`) and at the Tailwind config (the
`tailwindcss-animate` plugin does not bypass `motion-reduce:`).

Implementation pattern:

```tsx
<div className="motion-safe:animate-slide-up motion-safe:[animation-delay:200ms]">
  {/* content — default opacity is 1; under reduced-motion the
      animation is suppressed and the element stays visible. */}
</div>
```

`motion-safe:animate-slide-up` alone is sufficient. Appending
`motion-reduce:opacity-0` would force the element to opacity 0
under reduced-motion and HIDE it — the keyframe's starting opacity 0
only applies inside the active animation, so under reduce-motion the
element falls back to its default opacity (1) on its own. Adding the
override breaks that contract.

---

## Touch targets

| Surface            | Min target | Use                                       |
| ------------------ | ---------- | ----------------------------------------- |
| Buttons (any)      | 44 × 44 dp | Apple HIG and Material Design AA          |
| `<BottomNav>`      | 56 × 56 dp | Mobile thumb-zone                         |
| Inline chips       | 36 × 36 dp | Desktop follow-up only (not touch-only)   |
| Icon-button (nav)  | 44 × 44 dp | With 8px inner padding                    |
| Segmented control  | 36+ × 36+  | Tap width spans 1/3–1/2 of viewport       |
| Cursor links       | n/a        | Provide `cursor-pointer` AND focusable    |

When a visual element is "small" (e.g. an X dismiss), make the
clickable area larger via padding or absolute-positioned overlay
that still respects the min target.

---

## Forms

### Field association

Every `<Field>` wires `htmlFor`, `aria-labelledby`, and
`aria-describedby` exactly once. The consumer never has to set
these — the primitive does it.

### Validation messages

- Errors announced via `role="alert"` and tied via `aria-describedby`.
- Description text disappears when an error appears (single source
  read by screen reader).
- Success confirmed via `aria-live="polite"` toast — never via color
  alone.

### Required fields

- Mark with `*` in the label (visible).
- Also wire `aria-required="true"` (screen reader).
- Never rely on placeholder to communicate required.

### Autofill

`<Input>` sets `autoComplete` based on `name` (the canonical
Web Platform Tokens). Login/signup use the canonical values so
1Password, iCloud Keychain, Chrome Autofill all work.

---

## Live regions

| Surface                  | `aria-live` | `aria-atomic` |
| ------------------------ | ----------- | ------------- |
| AI streaming response    | `polite`    | `false`       |
| Toast notifications      | `polite`    | `true`        |
| Inline form errors        | `assertive` | `true`        |
| Network status banners   | `polite`    | `true`        |
| Online/offline indicator | `polite`    | `false`       |

`<Toast>` automatically configures its own live region. AI stream
content uses a single region per session, not per token.

---

## Headings and document outline

- One `<h1>` per page (the page title in `<PageHeader>`).
- `<h2>` → page section heading. `<h3>` → card title. Never skip a
  level going down.
- The `CardTitle` primitive renders `<h3>` by default; pass a
  `headingLevel` prop when a card needs to be at `h2` or `h4` (e.g.
  in a settings group).

---

## Color tokens and themes

Both `<html data-theme="light">` and `<html data-theme="dark">`
presets ship with WCAG-AA-compliant token values. The system never
relies on theme allow-lists — every primitive works in both themes.

`prefers-color-scheme` is the default theme selector when no
explicit theme is stored. Users can override via
`/settings/appearance`.

---

## High-zoom support

| Constraint                         | Target           |
| ---------------------------------- | ----------------- |
| Layout integrity at 200% zoom      | Layout intact, scrollable |
| Text size at 200% zoom             | ≥ 16px (no <14px body) |
| Hit targets at 200% zoom           | Still ≥ 44dp effective |
| Focus ring visibility at 200%     | Unchanged         |

The system has NO fixed pixel heights on text-only surfaces. Only
interactive surfaces have a fixed `min-h-44dp` target.

---

## Screen-reader contract

### Hidden text patterns

- `aria-hidden="true"` on decorative icons (lucide-react `aria-hidden`)
- `<span className="sr-only">` for context the SIGHTER user needs
  (e.g. "Currently on step 3 of 6" without visual clutter)
- Buttons with only an icon (`<Button size="icon">`) MUST supply
  `iconLabel` or `aria-label`

### Tables

- `<table>` rendered with `<caption>`, `<thead>`, `<th scope="...">`
- Sortable columns expose `aria-sort`
- Cell reading is column-major when needed (`role="grid"`)

### Dialogs / Sheets

- `aria-labelledby` → the dialog title id
- `aria-describedby` → the description id (optional)
- `role="dialog"` set by Radix

---

## Keyboard shortcut map

| Shortcut                       | Action                          |
| ------------------------------ | ------------------------------- |
| `Cmd/Ctrl + K`                 | Open Command Palette            |
| `/`                            | Focus search                    |
| `Cmd/Ctrl + .`                 | Open AI Home                    |
| `Cmd/Ctrl + Enter`             | Confirm dialog/destructive      |
| `Esc`                          | Close dialog/sheet/palette      |
| `Cmd/Ctrl + Shift + T`         | Toggle theme                    |
| `?`                            | Show keyboard shortcuts overlay |
| `g` then `t` / `j` / `c` / `a` | Today / Journal / Calendar / AI  |

All shortcuts are discoverable via the Command Palette (`>` command
list) and via the `?` overlay.

---

## Testing matrix (acceptance gate)

| Test                                 | Tooling                       |
| ------------------------------------ | ----------------------------- |
| Color contrast                       | `axe-playwright`, manual skip-lints |
| Keyboard navigation                  | Playwright keyboard tests     |
| Screen reader smoke (NVDA + VoiceOver) | Manual, every release      |
| Reduced motion preference            | Playwright `emulation` flag   |
| Touch-target minimums                | Storybook a11y addon          |
| High-zoom                            | Playwright `viewport` flag    |
| Form labels                          | `axe-playwright`              |

A surface cannot land without passing the matrix above. Failing
matrix items revert to draft until they pass.

---

## What we don't ship

- Auto-play any motion (no video, no audio)
- Timeouts that destroy data without warning
- Carousels that auto-rotate (manual rotation only)
- Hover-only affordances without keyboard equivalents
- Parallax (always)

---

*Orovi accessibility contract — last full review: this design system
pass. Site-wide a11y regressions must roll back the change, not the
contract.*
