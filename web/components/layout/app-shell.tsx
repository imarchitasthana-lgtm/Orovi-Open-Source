"use client";

import type { ReactNode } from "react";

import { Menu } from "lucide-react";

import { useGlobalUI } from "@/components/providers/global-ui-provider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils/cn";

import { Container } from "./container";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { BottomNav } from "./bottom-nav";

/**
 * `<AppShell>` — permanent application chrome.
 *
 * Provides:
 *   - Sticky topbar with brand, center, and trailing slots.
 *   - Persistent sidebar on tablet landscape and up.
 *   - Drawer-style sidebar below the tablet breakpoint.
 *   - Scrollable main content area with a skip-target id.
 *
 * The shell is intentionally chrome-only; it never fetches data
 * or holds business state.
 */
export interface AppShellProps {
  /** Slot rendered inside the sticky topbar (usually Topbar.Brand). */
  topbar?: ReactNode;
  /** Slot rendered inside the left sidebar. */
  sidebar?: ReactNode;
  /** Slot rendered inside the scrollable main content. */
  children: ReactNode;
  /** Optional className applied to the inner content container. */
  contentClassName?: string;
}

export function AppShell({ topbar, sidebar, children, contentClassName }: AppShellProps) {
  const { isMobileSidebarOpen, openMobileSidebar, closeMobileSidebar } = useGlobalUI();

  return (
    <div className="relative flex min-h-dvh flex-col bg-background text-foreground">
      {topbar ? (
        <Topbar>
          <Topbar.Brand className="flex items-center gap-2">
            <MobileMenuButton onOpen={openMobileSidebar} />
            {topbar}
          </Topbar.Brand>
        </Topbar>
      ) : null}
      <div className="flex min-h-0 flex-1">
        {sidebar ? (
          <>
            <aside className="hidden md:flex">
              <Sidebar variant="persistent">{sidebar}</Sidebar>
            </aside>
            <Sheet
              open={isMobileSidebarOpen}
              onOpenChange={(open) => (open ? openMobileSidebar() : closeMobileSidebar())}
            >
              <SheetContent side="left" className="w-auto p-0">
                <Sidebar variant="drawer">{sidebar}</Sidebar>
              </SheetContent>
            </Sheet>
          </>
        ) : null}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto" id="orovi-main">
          <Container className={cn("py-8 pb-24 md:pb-8", contentClassName)}>
            {children}
          </Container>
        </main>
      </div>
      {/* Primary navigation on phones — hidden on tablet/desktop. The
        fixed-position bar overlays scroll content, so app-shell's
        container compensates with extra padding-bottom on mobile. */}
      <BottomNav />
    </div>
  );
}

function MobileMenuButton({ onOpen }: { onOpen: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onOpen}
      className="md:hidden"
      iconLabel="Open navigation menu"
    >
      <Menu aria-hidden="true" />
    </Button>
  );
}
