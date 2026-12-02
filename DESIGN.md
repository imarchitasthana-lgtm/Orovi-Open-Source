---
version: v2
name: Orovi
description: A calm personal operating system with human warmth and an intelligent agent underneath. Deep green surfaces, warm ivory type, one teal signal. Local-first, editorial, never a generic AI dashboard.
colors:
  # ── Dark surfaces (the hero experience) ─────────────────────────────
  bg-deep: "#071611"          # Deepest — hero, immersive bands
  bg-base: "#0B1F1A"          # Obsidian green — the page background
  bg-surface: "#102A23"       # Forest — grouped content, sidebar
  bg-elevated: "#16362D"      # Deep green — cards, panels, dropdowns
  bg-hover: "#1C4239"         # Hover rows, active states
  bg-input: "#102723"         # Input fields, search

  # ── Borders (green gray, never pure black) ──────────────────────────
  border-subtle: "rgba(41,70,61,0.55)"
  border-default: "#29463D"
  border-strong: "#3A5A4E"
  border-accent: "rgba(93,202,165,0.35)"

  # ── Text (warm ivory, never pure white) ─────────────────────────────
  text-primary: "#F4F1EA"      # Ivory — headings, buttons
  text-secondary: "#A7B5AE"    # Sage gray — body copy
  text-muted: "#7E8F88"        # Placeholders, metadata
  text-disabled: "#4E5D57"
  text-on-accent: "#0B1F1A"

  # ── Accent — ONE teal signal ────────────────────────────────────────
  accent: "#5DCAA5"            # Orovi teal — the signal
  accent-hover: "#6ED6B3"
  accent-active: "#3FAE8C"
  accent-light: "#9FE1CB"      # Mint — the living-teal highlight
  accent-glow: "rgba(93,202,165,0.15)"
  accent-subtle: "rgba(93,202,165,0.08)"
  accent-strong: "rgba(93,202,165,0.20)"

  # ── Semantic — muted, never contaminating the brand ─────────────────
  success: "#6FCF97"
  warning: "#E7C873"
  error: "#D97878"
  info: "#8EB9D9"

  # ── Light mode — warm ivory, not generic SaaS white ─────────────────
  light-bg: "#F4F1EA"
  light-surface: "#FAF9F6"
  light-border: "#DDE2DD"
  light-text-primary: "#17201C"
  light-text-secondary: "#65736D"
  light-accent: "#397F68"
  light-accent-soft: "#D8F0E6"

rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  full: "9999px"

spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  6: "24px"
  8: "32px"
  12: "48px"
  16: "64px"
---

> September 30, 2026 visual refresh: the app now uses charcoal surfaces, warm ivory text and sage accents. The public landing page uses the inverse ivory surface with the same accent family. Cloud AI replaces the older local-only direction. The current tokens in `web/app/globals.css` are authoritative; older examples below describe previous iterations.

# Orovi — Premium Design System

Orovi is a **calm personal operating system with human warmth** and an
intelligent agent underneath. The visual identity exists to make that
true on screen: deep green surfaces that feel like a quiet room, warm
ivory type instead of clinical white, and **one teal signal** that means
"this matters".

The market is already full of `dark background + purple gradient +
glowing cards + AI sparkle`. That is visual wallpaper. Orovi's
opportunity is the opposite: **a calm personal OS with an editorial
warmth and an agent that shows its work.**

The rule that governs every screen:

> **80% calm interface + 15% personality + 5% magic.**
> If everything is magical, nothing feels magical.

---

## 1. Colour

### Dark mode — the hero experience

Orovi is dark-mode-first. The palette avoids pure black (`#000000`)
entirely: the deepest surface is `#071611`, a green-black that reads as
restful rather than oppressive.

| Role | Token | Hex |
|------|-------|-----|
| Page background | `bg-base` | `#0B1F1A` |
| Grouped surface | `bg-surface` | `#102A23` |
| Card / elevated | `bg-elevated` | `#16362D` |
| Hover / active | `bg-hover` | `#1C4239` |
| Input | `bg-input` | `#102723` |
| Border | `border-default` | `#29463D` |
| Primary text | `text-primary` | `#F4F1EA` |
| Secondary text | `text-secondary` | `#A7B5AE` |
| Accent | `accent` | `#5DCAA5` |
| Accent highlight | `accent-light` | `#9FE1CB` |

Depth comes from **background luminance steps**, not from shadow. A card
is a lighter green, not a drop shadow on a dark page.

### Light mode — warm ivory, editorial

Light mode is deliberately *not* white. Warm ivory gives Orovi an
editorial, intentional feel; `#FFFFFF` makes it read like generic SaaS.

| Role | Token | Hex |
|------|-------|-----|
| Page background | `light-bg` | `#F4F1EA` |
| Cards | `light-surface` | `#FAF9F6` |
| Primary text | `light-text-primary` | `#17201C` |
| Secondary text | `light-text-secondary` | `#65736D` |
| Borders | `light-border` | `#DDE2DD` |
| Accent | `light-accent` | `#397F68` |
| Accent soft | `light-accent-soft` | `#D8F0E6` |

### The accent rule

**One accent. Teal. Used as a signal, not as wallpaper.**

Teal appears on: the primary action on a screen, the active nav item, the
agent's presence, progress moments, and successful actions. It does not
appear on every card, every icon, or every heading.

> Backgrounds are green. Type is ivory. **Teal is the signal.**

---

## 2. Typography

One family, three weights, hierarchy from **scale and spacing** — not
from weight jumps.

- **Primary:** `Geist Variable` with `font-feature-settings: "cv01", "ss01", "liga"`
- **Monospace:** `Geist Mono` for timestamps, code, tool names, data
- **Fallback:** `Inter`, then the system stack

| Role | Size | Weight | Tracking |
|------|------|--------|----------|
| Display | 32–40px | 600 | `-0.03em` |
| Page heading | 24–28px | 600 | `-0.02em` |
| Section heading | 16–18px | 600 | `-0.01em` |
| Body | 14–16px | 400 | `0` |
| Secondary | 13–14px | 400 | `0` |
| Label (uppercase) | 12px | 500 | `+0.02em` |

Body copy never goes bold. Premium interfaces get hierarchy from scale
and whitespace, not from aggressive weight.

---

## 3. Cards

```css
border-radius: 16px;                 /* --radius-lg */
border: 1px solid #29463D;
box-shadow: 0 8px 30px rgba(0,0,0,0.18);
padding: 20px;
```

Moderate padding, one hairline border, a whisper of shadow. **No giant
rounded rectangles, no glow, no gradient.**

```text
┌─────────────────────────────┐        ┌─────────────────────────────┐
│ Today's progress            │        │ ✨✨ HUGE GLOWING CARD ✨  │
│ 72%                         │        │        72% 🔥🚀             │
│ ███████████████░░░░         │        └─────────────────────────────┘
│ You're building momentum.   │                    ❌ this
└─────────────────────────────┘  ✅ this
```

---

## 4. Buttons

| Variant | Background | Text | Radius |
|---------|-----------|------|--------|
| Primary | `#5DCAA5` | `#0B1F1A` | 12px |
| Secondary | transparent + `1px solid #29463D` | `#F4F1EA` | 12px |
| Ghost | none | text + subtle hover bg | 12px |

No glowing gradients on buttons. One primary action per view.

---

## 5. The signature effect — "Living Teal"

Orovi needs one recognisable visual language. That is a very low-opacity
teal bloom:

```css
background: radial-gradient(
  circle at 50% 0%,
  rgba(93, 202, 165, 0.10),
  transparent 45%
);
```

Reserved for: AI interactions, progress moments, important insights,
Orovi's presence, and successful actions. **Not every card.**

---

## 6. Orovi's presence

Orovi is not a chatbot bubble that takes over the screen. It is a
**quiet presence inside the operating system**.

```text
          ✦

     Orovi noticed

  You've been consistent with
  your morning routine.

        Keep going →
```

A small mark, one observation, one next step. The orb floats *very*
slowly (≈4s, `translateY(0) → translateY(-4px) → translateY(0)`) — alive,
never bouncing.

---

## 7. Motion

Orovi should feel alive but calm. No springs, no bounce.

| Movement | Duration |
|----------|----------|
| Hover | 120–180ms |
| Page transition | 150–250ms |
| Card entrance | 200–350ms |
| AI response | fade + small rise |
| Presence float | 3–4s loop |

All motion respects `prefers-reduced-motion: reduce`.

---

## 8. Spacing

A real 4px-based scale: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64`.

Most screens live at **16–32px**. Consistency is what makes an interface
feel expensive; `17px` and `23px` are how it feels cheap.

---

## 9. Icons

**Lucide**, 18–20px, thin, consistent. No 3D icons, no emoji icons, no
colourful icons, no mixing packs. The interface must read as one system.

---

## 10. Navigation

A left sidebar. The active item is a **teal tint**, not a giant coloured
pill:

```text
OROVI
⌂ Home
✦ Today
✓ Tasks
◷ Journal
▣ Projects
◎ Growth
────────
✧ Hermes
────────
⚙ Settings
```

Active state: `background: rgba(93,202,165,0.10)` · `color: #9FE1CB`.

---

## 11. Data visualisation

Primary `#5DCAA5` · secondary `#9FE1CB` · neutral `#6E7D76` · grid
`#29463D`. Charts should read as **information**, not decoration.

---

## 12. Status colours

Muted, never contaminating the brand palette.

| Status | Hex |
|--------|-----|
| Success | `#6FCF97` |
| Warning | `#E7C873` |
| Error | `#D97878` |
| Info | `#8EB9D9` |

---

## 13. Imagery

Warm, natural, human, slightly editorial: desks, notebooks, sunlight,
plants, architecture, people doing actual things, subtle textures.

Never: generic smiling startup people, neon AI brains, robots, holograms,
purple circuitry, "AI technology" stock imagery.

---

## 14. Branding

The wordmark gets breathing room. The interface does the branding — the
product should be recognisable without constantly saying its own name.

```text
OROVI          ✅
OROVI ✨🚀 AI   ❌
```

---

## Implementation

Tokens live in **`web/app/globals.css`** (CSS custom properties) and are
surfaced to Tailwind in **`web/tailwind.config.ts`**. Every component
binds to the variables, so changing the theme is a `:root { --… }` edit —
never a search-and-replace across components.

```css
:root {
  /* Dark surfaces */
  --background: #0B1F1A;
  --color-bg-surface: #102A23;
  --color-bg-elevated: #16362D;
  --color-bg-hover: #1C4239;
  --border-default: #29463D;

  /* Type */
  --text-primary: #F4F1EA;
  --text-secondary: #A7B5AE;

  /* The signal */
  --accent: #5DCAA5;
  --accent-light: #9FE1CB;

  /* Radius */
  --radius-sm: 8px;
  --radius: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;

  /* Space */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --space-16: 64px;
}
```

### Review checklist

1. [ ] Only one teal accent on screen, and only where it means something
2. [ ] No pure `#000000` or `#FFFFFF` in the dark theme
3. [ ] Cards use a 16px radius and a hairline border — no glow
4. [ ] Type hierarchy comes from scale + spacing, not bold
5. [ ] Borders are `#29463D`, never a bright line
6. [ ] Living teal appears only on agent / progress / insight surfaces
7. [ ] Motion is 120–350ms and respects `prefers-reduced-motion`
8. [ ] Spacing lands on the 4px scale
9. [ ] Icons are Lucide only
10. [ ] The screen still reads as calm with the accent removed
