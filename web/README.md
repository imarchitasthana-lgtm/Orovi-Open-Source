# Orovi — `@orovi/web`

The web companion for **Orovi** — *"Ascend into your better self."*

Orovi is an AI-powered personal growth companion designed to help people improve
themselves through reflection, discipline, learning, and consistent action. This
package is the tablet-first Mission Control surface: journal, habits, reading,
calendar, settings, and a calm chat companion that notices your patterns across
them all.

## Quickstart

```bash
cd web
npm install
cp .env.example .env.local       # fill in NEXT_PUBLIC_HUB_URL + NEXT_PUBLIC_SUPABASE_URL etc.
npm run dev                      # http://localhost:3000
```

Verify the foundation:

```bash
npm run typecheck                # strict tsc, no emit
npm run lint                     # next/core-web-vitals + ts/restructuring rules
npm test                         # vitest unit + a11y assertions
npm run build                    # production bundle (standalone output)
```

## What's inside

- **App Router (Next.js 15, React 19).** Server-component-first; client islands
  are opt-in.
- **TanStack Query v5** with envelope-aware retry policy (`RETRIABLE` category only).
- **`Radix UI`** primitives for the dialog / tabs / popover family so a11y is
  correct at the DOM layer.
- **Tailwind 3.4** with `darkMode: ["class", '[data-theme="dark"]']` — themes flip
  via a class on `<html>`.
- **CSS-variable design tokens** in `app/globals.css`. Dark mode default; light /
  high-contrast are one-shutter rewrites.
- **Tablet-first geometry.** `md = 1024 px` matches the Lenovo TB-8505F landscape.
  Container max `1440 px`.
- **Orovi companion system prompt** (`web/lib/ai/system-prompt.ts`) — growth
  voice, cross-surface routing, privacy-respecting.

See the design inventory at [`docs/frontend/README.md`](../docs/frontend/README.md).

## Project layout

```
web/
├── app/                         # Next.js App Router (root + (auth) + (app))
├── components/
│   ├── providers/               # Theme, Query, Toast, Auth
│   ├── ui/                      # 30+ shadcn-style primitives
│   └── layout/                  # AppShell, Container, Grid, Stack, ...
├── hooks/                       # useDebounce, useOnline, useHotkeys, ...
├── lib/
│   ├── api/                     # apiCall + Zod-typed envelopes + per-domain contracts
│   ├── ai/                      # Orovi companion system prompt
│   ├── auth/                    # Principal types + Supabase session + localStorage
│   ├── utils/                   # cn, date, number, format, id
│   └── validation/              # envelope, common schemas
├── config/                      # env, site, navigation, tokens
├── public/                      # icons, manifest, sw, offline.html
├── tests/                       # vitest unit + rendering assertions
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

## Brand & voice

- **Manifest `id`**: `orovi`.
- **HTML data attributes**: `data-orovi-density`, `data-orovi-font-scale`,
  `data-orovi-animations`, `data-orovi-reduced-motion`.
- **localStorage namespace**: every persisted key lives under an `orovi.*`
  prefix (`orovi.session.*`, `orovi.settings.*`, `orovi.theme.*`).
- **Skip-link target**: `<main id="orovi-main">` is the destination used by
  the global "Skip to main content" assistive-technology link.

## Validation Report (Phase 1.2)

| Concern | Status |
| ------- | ------ |
| Strict TypeScript | Yes (`noUncheckedIndexedAccess`, `noImplicitOverride`) |
| ESLint | `next/core-web-vitals` + `no-explicit-any` |
| Bundle shape | `output: "standalone"` for tablet kiosk |
| A11y | Radix primitives; WCAG AA contrast tokens; visible focus ring; `prefers-reduced-motion` honored |
| Dark mode | Default; CSS-variable tokens; `:root,[data-theme="dark"]` |
| Light mode | Future-ready; `[data-theme="light"]` block declared in CSS |
| Test | Vitest + Testing Library; comprehensive suite |

## Backend notes

The hub at `hub/` is FastAPI on Python 3.12 with the canonical "Supabase →
device-register → hub JWT" handshake. Frontend auth wiring lives in
`web/lib/api/auth.ts` (Supabase REST) and `web/components/providers/auth-provider.tsx`
(hub device exchange). For local dev, point both `web/.env.local` and `hub/.env`
at the same Supabase project (CLI local stack or hosted).
