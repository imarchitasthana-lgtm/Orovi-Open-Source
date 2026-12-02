"use client";

import type { ReactNode } from "react";

import { AuthProvider } from "./auth-provider";
import { GlobalUIProvider } from "./global-ui-provider";
import { NotificationProvider } from "./notification-provider";
import { PWAProvider } from "./pwa-provider";
import { QueryProvider } from "./query-provider";
import { SettingsProvider } from "./settings-provider";
import { ThemeProvider } from "./theme-provider";
import { ToastProvider } from "./toast-provider";
import { TourProvider } from "@/components/ui/tour";

/**
 * Top-level provider stack.
 *
 * Order is deliberate:
 *   1. Theme — sets data-theme on <html> before children paint.
 *   2. Settings — owns global user preferences (density, font scale,
 *                 motion, high contrast) that the rest of the app reads.
 *   3. Notification — local inbox state; sits above GlobalUI so the
 *                     bell badge and toast surface share a queue.
 *   4. GlobalUI — owns chrome state (mobile sidebar, command palette,
 *                 notification center) and reads notification state
 *                 for the bell badge.
 *   5. Query  — TanStack client needs to exist before any consumer
 *               fires a query during a useEffect.
 *   6. Auth   — Reads principal from localStorage on mount; sits
 *               below Query so future useQuery hooks can react to it.
 *   7. Toast  — Sonner mounts a portal; we want it above everything.
 *   8. PWA    — Registers the service worker and renders global
 *               offline / install UI without blocking the tree.
 *   9. Tour   — Guided tour overlay; sits at top level for z-index.
 *
 * `app/layout.tsx` wraps the entire app once; per-route layouts
 * MUST NOT re-instantiate these.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <NotificationProvider>
          <GlobalUIProvider>
            <QueryProvider>
              <AuthProvider>
                <ToastProvider>
                  <TourProvider>
                    <PWAProvider>{children}</PWAProvider>
                  </TourProvider>
                </ToastProvider>
              </AuthProvider>
            </QueryProvider>
          </GlobalUIProvider>
        </NotificationProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}
