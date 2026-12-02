# Orovi — Responsive Adaptation

> The 13th meta-layer. Closed-set device + capability + shape
> taxonomy. Every page, component, and future feature must observe
> the rules in this document.

Orovi should feel native everywhere: small phones, foldables,
tablets, laptops, desktops, ultra-wide monitors, and the devices we
haven't seen yet. This document is the source of truth the
responsive fabric follows. Editing it should require a design-system
review; if the rules change, the closed unions in
`web/lib/responsive/types.ts` must also change in lockstep.

---

## 1. The three axes

Responsive reasoning reads three independent axes:

| Axis              | Source                                       | Cardinality |
| ----------------- | -------------------------------------------- | ----------- |
| **Surface**       | width × orientation (7 buckets)               | 7           |
| **Capability**    | pointer / hover media queries                | 4           |
| **Orientation**   | `(orientation: portrait)` + ratio degenerate | 3 (square) |

The dispatcher composes all three into a single `CapabilityPack`
that downstream components read once.

### 1.1 Surface (7 buckets)

Closed set in `DEVICE_SURFACE_PROFILES`:

```
phone_small         < 360
phone_large         360 – 1023
tablet_portrait     [640 – 1023) + height ≥ width
tablet_landscape    ≥ 1024  + width ≥ height (also covers 1024 – 1279 landscape)
laptop              1280 – 1439
desktop             1440 – 1919
ultrawide           ≥ 1920
```

Square foldables (Microsoft Duo book mode, Galaxy Z Fold inner
display) classify as the narrower of the two buckets with
`orientation="square"`. Tests pin the boundary at `ratio ≥ 1.05`.

### 1.2 Capability (4 buckets)

Closed set in `CAPABILITY_PROFILES`:

```
touch_primary       (pointer: coarse)            ∧  ¬(hover: hover)
precision_primary   (pointer: fine)              ∧  (hover: hover)
stylus_primary      (pointer: coarse)            ∧  ¬(hover: hover)  ∧  (any-hover: hover)
hybrid              (pointer: coarse)            ∧  (hover: hover)
```

The `(pointer: coarse | fine)` query MUST match at least one of
them; the fallback (no UA hint) defaults to `precision_primary` so
a malformed UA never lands a desktop user on the touch chrome.

### 1.3 Orientation (3 buckets)

`portrait` — height > width × 1.05
`landscape` — width > height × 1.05
`square` — aspect ratio < 1.05

---

## 2. Closed shell shapes

The map from `(surface, orientation)` to `AdaptiveShellShape` lives
in `deriveAdaptiveShellShape(surface, orientation)`. Adding a new
shape requires:

1. Adding to the `ADAPTIVE_SHELL_SHAPES` closed union.
2. Adding a row to the `PANE_VISIBILITY` and `PANE_COLUMNS` tables
   in `derivers/derive-adaptive-shell.ts`.
3. Adding a row to `SHAPE_CLASSES` and `SHAPE_GAP` in
   `dashboard-by-device.tsx`.
4. Adding a row to the dispatchers (Navigation + Chat) that branches
   on the new shape.
5. Adding test coverage in `tests/lib/responsive/responsive.test.ts`.

The closed shape taxonomy is:

```
single_column        — phone portrait
two_column_compact   — phone landscape (rare; cascade uses nav rail)
two_column           — tablet portrait
three_panel          — tablet landscape / laptop
master_detail        — desktop
command_center       — ultrawide
```

---

## 3. The closed pane taxonomy

Six `PaneKind`s — the dispatcher composes these into the shell:

```
navigation          — left chrome (sidebar / rail / bottom nav)
primary             — the day's main work area
ai_panel            — right AI dock
sub_detail          — secondary column (desktop+)
ambient_analytics   — analytics strip (ultrawide only)
command_strip       — overlay strip (ultrawide only)
```

Each shell shape declares which panes it renders and which
12-column tracks each pane occupies. The tracks are integer counts;
the dispatcher maps them to Tailwind `col-span-N` classes via a
fixed table (no template-string interpolation, so the JIT picks
them up).

### Closed visibility table

```
single_column        → primary
two_column_compact   → navigation + primary
two_column           → navigation + primary
three_panel          → navigation + primary + ai_panel
master_detail        → navigation + primary + ai_panel + sub_detail
command_center       → everything
```

### Closed column table (12-col tracks)

```
single_column        → primary: 12
two_column_compact   → navigation: 3, primary: 9
two_column           → navigation: 3, primary: 9
three_panel          → navigation: 2, primary: 7, ai_panel: 3
master_detail        → navigation: 2, primary: 5, ai_panel: 3, sub_detail: 2
command_center       → navigation: 2, primary: 4, ai_panel: 3, sub_detail: 2, ambient: 1
```

---

## 4. Hook contract

All response hooks are SSR-safe and share this shape:

- During SSR + first paint, the hook returns a typed fallback
  (`CAPABILITY_SSR_FALLBACK`, `DEVICE_SSR_FALLBACK`, zero insets,
  `xs` breakpoint).
- On mount, the hook subscribes to matchMedia and (when relevant)
  ResizeObserver / getComputedStyle.
- Each subscription re-emits a typed snapshot when its source flips.

| Hook                       | Returns                                              |
| -------------------------- | ---------------------------------------------------- |
| `useDeviceProfile`         | `DeviceSnapshot` (3-bucket profile)                  |
| `useOrientation`           | `Orientation2` (incl. square)                       |
| `useTouchCapability`       | `{ coarse, canHover, anyFine, anyHover }`            |
| `usePreferredInputMode`    | `CapabilitySnapshot` (full)                          |
| `useSafeAreaInsets`        | `{ top, right, bottom, left }`                       |
| `useContainerQuery(ref)`   | `ContainerBreakpoint` (`xs` / `sm` / `md` / `lg`)    |

---

## 5. Component contract

Every responsive component follows this pattern:

1. **Reads both axes** — surface for layout AND capability for input.
2. **No matchMedia at the component level** — read the typed hooks.
3. **Tailwind classes via class table** — never template-string
   interpolation. The only fixed grid track set is `grid-cols-N`
   for N ∈ {1..6} and `col-span-N` for N ∈ {0..12}.
4. **Test surface override** — every primitive accepts a `surface:`
   (or `profile:`) prop so tests bypass matchMedia entirely.
5. **Data attributes as contracts** — `data-surface`,
   `data-shape`, `data-capability`, `data-direction`. Dispatchers
   read these; downstream integrations rely on them.

---

## 6. Primitive components

| Component            | Behavior on every surface                                                   |
| -------------------- | ---------------------------------------------------------------------------- |
| `AdaptiveGrid`       | 1 / 2 / 2 / 3 / 3 / 4 / 5 cols by surface (clamps via min/max).              |
| `CascadingStack`     | Vertical on phone portrait; horizontal at tablet+ (overrides on phone landscape). |
| `ResponsiveCard`     | compact / standard / standard / standard / standard / hero / hero by surface (overridable via size=). |
| `ResponsiveTable`    | Compact card list on phone/touch; full `<table>` on desktop/precision.       |
| `DeviceSwitch`       | Renders one of seven slots; falls back through an ordered list.              |
| `InlineCluster`      | Flex row that wraps; tight gap on touch + precision, loose gap on desktop.  |
| `DashboardByDevice`  | Composition entry-point — dispatches panes per pack.                        |
| `NavigationByDevice` | Bottom nav / sidebar rail / sidebar rail / desktop sidebar / desktop sidebar per surface. |
| `ChatByDevice`       | Phone FAB + sheet / tablet inline strip / right dock (collapsed) / right dock (open) per surface. |

---

## 7. Per-pillar adoption

Pillar pages should consume the responsive fabric by:

- **Picking primitives** — AdaptiveGrid for widget trays,
  CascadingStack for header rows, ResponsiveTable for tabular lists.
- **Using dispatchers** — the app shell picks `NavigationByDevice`
  and `ChatByDevice` once, so pillar pages never reimplement
  top/right chrome.
- **Honoring surf/ability** — if a pillar exposes a `useDeviceProfile`
  check, it must use the typed hooks, never raw width.

Pillars do NOT need to expose a per-pillar `by-device` wrapper; the
primitives do the rendering. Pillar pages that already exist
(tasks, journal, knowledge, calendar, goals, focus, automation,
memory, privacy) can opt in incrementally.

---

## 8. Anti-patterns

The following will be rejected by code review:

- **Branch on raw width** — always use the typed hooks.
- **Branch on `window.matchMedia(...).matches` synchronously** — the
  React hooks are SSR-safe; the synchronous matchMedia makes the
  component render-different across SSR + client.
- **Interpolate Tailwind classes via template strings** — `\`grid-cols-${n}\``
  is invisible to the JIT. Use the closed tables.
- **Hardcode px widths** — read `CHROME_GEOMETRY[profile]` from
  `web/lib/responsive/layout-config.ts`.
- **Reach into a sibling lib folder from a deriver** — keep
  derivers pure, source data only from their own `inputs` bundle.
- **Add a sixth `PaneKind`** without updating every dispatcher and
  every shape's visibility + columns table.
- **Add a third `CapabilityProfile`** without updating every
  consumer (chat, navigation, dashboard, primitives).
- **Render MobileBottomNav on tablet** — it has `md:hidden` baked
  in so the styling is safe, but the chrome is wrong for tablet
  posture; the dispatch table is the source of truth.

---

## 9. Performance budget

| Surface                   | First-paint budget | Initial script bundle | Notes                                          |
| ------------------------- | ------------------ | --------------------- | ---------------------------------------------- |
| phone_small               | 80 ms              | ≤ 180 KB gz           | low-end Android, render minimal chrome         |
| phone_large               | 80 ms              | ≤ 200 KB gz           | iOS Safari baseline                            |
| tablet_portrait           | 100 ms             | ≤ 220 KB gz           | iPad mini                                      |
| tablet_landscape          | 120 ms             | ≤ 260 KB gz           | iPad Pro 11"; AI panel mounts permanently      |
| laptop                    | 140 ms             | ≤ 320 KB gz           | 13" MacBook Pro                                |
| desktop                   | 160 ms             | ≤ 360 KB gz           | 16"+ monitors                                  |
| ultrawide                 | 200 ms             | ≤ 400 KB gz           | 32"+ curved; analytics + command strip mount   |

Testing surface — these budgets are not enforced by CI yet, but the
renderer's progressive enhancement layers (heavier charts only on
desktop, AI panel stays collapsed until first user action on
tablet) keep the budgets honest.

---

## 10. Math anchors

Hand-picked constants the responsive layer pins. Centralized so
changes require a design-system review.

```
RESPONSIVE_FIXTURE_NOW       2026-08-12T14:30:00.000Z
BREAKPOINT_TABLE             phone_small 0,
                             phone_large 360,
                             tablet      1024,
                             laptop      1280,
                             desktop     1440,
                             ultrawide   1920
TOUCH_TARGET_MIN_PX          mobile 44, tablet 40, desktop 32
ai_panel widths              mobile 0, tablet 320, desktop 360
sidebar widths               mobile 0, tablet 72, desktop 256
content padding              mobile 16, tablet 24, desktop 32
motion enter duration        mobile 180ms, tablet 220ms, desktop 240ms
```

These exist as named constants in `web/lib/responsive/devices.ts`
and `layout-config.ts`. Consumers must import them — never inline.
