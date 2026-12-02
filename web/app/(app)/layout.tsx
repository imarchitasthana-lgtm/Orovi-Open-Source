import type { ReactNode } from "react";

import { AppShell } from "@/components/layout";
import { RequireAuth } from "@/components/auth/require-auth";
import { CommandPalette } from "@/components/ui/command-palette";
import { OfflineBanner, SyncStatusBadge } from "@/components/responsive";
import { OviCompanion } from "@/components/companion/ovi-companion";
import { MobileBottomNav, KeyboardShortcutsHelp } from "@/components/layout";

import { PrivacyUpdateNotice } from "./privacy-update-notice";
import { TopbarChrome } from "./topbar-chrome";
import { SidebarChrome } from "./sidebar-chrome";

/**
 * `(app)` layout — authenticated app shell.
 *
 * Phase 1.4 wires the full application chrome. The topbar and sidebar
 * chrome are extracted into client components so this layout can stay
 * a server component. All feature routes inside this group are guarded
 * by `RequireAuth`; unauthenticated users are redirected to `/login`.
 *
 * Phase 11 — responsive fabric — adds three siblings that are
 * self-toggling based on the device profile:
 *   - `<OfflineBanner />` slides under the topbar on offline.
 *   - `<SyncStatusBadge />` lives in the topbar (mobile/tablet).
 *   - `<MobileBottomNav />` replaces the existing per-pillar nav
 *     on mobile (`md:hidden`).
 *
 * Each component reads its own device profile via `useDeviceProfile`
 * so the layout file remains a server component. None of the new
 * pieces affect desktop users.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      topbar={
        <>
          <TopbarChrome />
          <OfflineBanner />
        </>
      }
      sidebar={
        <>
          <SidebarChrome />
          <SyncStatusBadge compact className="pointer-events-auto mx-3 mb-4 mt-auto self-start" />
        </>
      }
    >
      <div className="min-h-screen w-full min-w-0 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <RequireAuth>
          <PrivacyUpdateNotice />
          {children}
          <OviCompanion />
          <CommandPalette />
          <MobileBottomNav />
          <KeyboardShortcutsHelp />
        </RequireAuth>
      </div>
    </AppShell>
  );
}
