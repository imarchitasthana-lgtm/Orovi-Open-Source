"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useHotkeys } from "@/hooks/use-hotkeys";

import { useGlobalUI } from "@/components/providers/global-ui-provider";
import { NotificationCenter } from "@/components/ui/notification-center";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/ui/brand-mark";

/**
 * Topbar chrome — rendered inside the AppShell topbar alongside
 * the mobile-menu button (which is owned by `app-shell.tsx`,
 * NOT this component). At md+ the persistent sidebar already
 * hosts the Orovi brand, so this topbar renders a left slot
 * on mobile only — keeping the desktop chrome uncluttered.
 *
 * The topbar stays utilitarian (search, notifications). The
 * page-specific heading is owned by the in-page
 * `<DashboardGreeting>` or `<PageHeader>` composite on each
 * feature route.
 *
 * Kept as a separate client component so `app/(app)/layout.tsx`
 * can remain a server component.
 */
export function TopbarChrome() {
  const { openCommandPalette } = useGlobalUI();
  const router = useRouter();
  useHotkeys([["mod+shift+c", () => router.push("/capture")]], true, { allowInInput: false });

  return (
    <>
      {/*
       * Mobile-only wordmark. At md+ the persistent sidebar already
       * hosts the Orovi brand, so duplicating it in the topbar would
       * waste the first row of the chrome. The mobile menu button
       * sits to the left of this mark on the same slot.
       */}
      <div className="flex items-center gap-3 md:hidden">
        <BrandMark size={26} className="text-foreground" aria-hidden="true" />
        <span className="font-semibold tracking-tight text-foreground">Orovi</span>
      </div>
      <div className="flex flex-1 items-center justify-end gap-2">
        <Button asChild variant="outline" size="sm" className="h-10 gap-2">
          <Link href="/capture" aria-label="Quick capture" title="Quick capture (Ctrl/Cmd+Shift+C)">
            <Plus aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">Capture</span>
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-10 gap-2 px-3 text-muted-foreground hover:text-foreground"
          onClick={openCommandPalette}
          aria-label="Search all your records"
        >
          <Search aria-hidden="true" className="h-4 w-4" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="ml-1 hidden rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline-block">
            Ctrl / ⌘ K
          </kbd>
        </Button>
        <NotificationCenter />
      </div>
    </>
  );
}
