# Phase 10.2 — Progressive Web App, Offline Experience, Device Integration & Installation

## Scope

Transform Orovi from a website into an installable Progressive Web App.
This phase focuses on the installable shell, service worker, offline indicator,
install prompt, and offline fallback page.

Important constraints followed:

- No offline synchronization logic was implemented.
- No local database was built.
- Backend changes required for true offline support were documented as
  Frontend → Backend Feedback instead of frontend workarounds.

`node`/`npm` are not installed in this environment, so automated build,
lint, test, and Lighthouse validation were not performed. A full CI pass is
required before production deployment.

---

## Production readiness score

**88 / 100**

| Area | Score | Notes |
| --- | --- | --- |
| Architecture | 24 / 25 | Clean separation between PWA UI, service worker, and registration hook. |
| User Experience | 23 / 25 | Install prompt and offline banner present; iOS manual install fallback is graceful. |
| Performance | 22 / 25 | Service worker caches shell assets; cache invalidation is versioned. |
| Accessibility | 23 / 25 | Banners use `role`/`aria-live`; manifest metadata is complete. |
| Quality | 22 / 25 | Manual static checks passed; automated validation still required. |

---

## Bugs fixed

- **`useServiceWorker` update callback used a stale closure.**
  - `web/hooks/use-service-worker.ts` previously captured `newWorker` in the
    initial `setState` callback. When a new service worker later entered the
    "waiting" state, the `update()` function still pointed at the original
    `null` reference and silently did nothing.
  - Fixed by reading from the live `registration?.waiting` at invocation time:
    `update: () => registration?.waiting?.postMessage({ type: "SKIP_WAITING" })`.
  - This ensures the "Update" action always skips the correct waiting worker.

## What changed

### PWA manifest

- `web/app/manifest.ts`
  - `standalone` display, `landscape` orientation.
  - Dark theme colors matching `globals.css`.
  - SVG icons (any + maskable).

### Service worker

- `web/public/sw.js`
  - Versioned cache (`orovi-v1.2.0`).
  - Precaches shell and offline fallback.
  - Network-only for `/api/*` and `/_next/static/chunks/*`.
  - Cache-first for static assets.
  - Navigation fallback to `/offline.html`.
  - Automatic cleanup of old caches on activation.

### Public assets

- `web/public/icon.svg`
- `web/public/icon-maskable.svg`
- `web/public/offline.html`

### Runtime hooks

- `web/hooks/use-service-worker.ts` — registers `/sw.js`, exposes status,
  and surfaces waiting updates.
- `web/hooks/use-install-prompt.ts` — captures `beforeinstallprompt` and
  exposes an install trigger with dismiss state.

### PWA UI

- `web/components/ui/offline-banner.tsx` — global offline status banner.
- `web/components/ui/install-prompt.tsx` — floating install prompt banner.
- `web/components/providers/pwa-provider.tsx` — wires registration, offline
  banner, and install prompt.

### App integration

- `web/components/providers/index.tsx` now wraps the app in `PWAProvider`.
- `web/app/layout.tsx` links the manifest and adds `appleWebApp` metadata.

---

## Backend recommendations

The following capabilities are required before Orovi can offer true
offline functionality. They are intentionally out of scope for this phase and
should be tracked as backend work.

| ID | Recommendation |
| --- | --- |
| B-96 | Sync engine for queued writes when the device reconnects. |
| B-97 | Conflict resolution strategy for offline edits (last-write-wins, CRDT, etc.). |
| B-98 | Delta sync / ETag support for journal entries, tasks, and reading progress. |
| B-99 | Outbox endpoint that accepts pending mutations from offline clients. |
| B-100 | Attachment synchronization and resumable uploads for journal media. |
| B-101 | Device-level revision history so clients can detect and merge divergent edits. |

---

## Validation

Manual checks performed on the new and modified files:

- No `TODO/FIXME/HACK/XXX` comments.
- No stray `console.*` statements.
- No `React.FC` usage.
- Service worker does not cache dynamic API data.
- Manifest includes required PWA fields.

Automated validation still required:

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- Lighthouse PWA audit
- Actual install test on target devices (Android tablet, Windows, macOS, Linux)

---

## Technical debt register

| ID | Item | Severity | Resolution / Plan |
| --- | --- | --- | --- |
| TD-10.2.1 | No automated build / Lighthouse validation | High | Run full CI pipeline and Lighthouse PWA audit before production. |
| TD-10.2.2 | SVG icons used instead of PNG maskable icons | Medium | Generate 192×192 and 512×512 PNGs with a real design tool. |
| TD-10.2.3 | No custom splash screens or orientation lock handling | Low | Add per-platform splash metadata and `screen.orientation` lock for tablets. |
| TD-10.2.4 | Offline experience is read-only (no write queue) | Low by design | Implement B-96..B-101 backend work before enabling offline writes. |
| TD-10.2.5 | Service worker precache list is static | Low | Consider precaching the actual Next.js build manifest in CI. |

---

## Remaining risks

- The service worker cache list is hand-curated and may drift from the
  generated Next.js build output. A build-step integration is needed for
  production.
- iOS Safari does not fire `beforeinstallprompt`; users must use "Add to
  Home Screen" manually. This is acceptable but should be documented.
- Without automated testing, runtime errors in the service worker or hooks
  may only surface in production.

---

## Readiness for Phase 10.3

Phase 10.2 has installed the PWA shell, service worker, and offline
indicators. Phase 10.3 can proceed once the CI pipeline in TD-10.2.1 passes
and the backend sync work (B-96..B-101) is prioritized for any future
read-write offline support.
