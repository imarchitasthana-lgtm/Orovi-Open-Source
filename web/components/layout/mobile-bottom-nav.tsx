"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  X,
  Keyboard,
  LayoutDashboard,
  Workflow,
  FolderKanban,
  ChartNoAxesCombined,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { navigation, isPathActive } from "@/config/navigation";
import { Button } from "@/components/ui/button";
import { CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useHotkeys } from "@/hooks/use-hotkeys";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Today: LayoutDashboard,
  "Growth Graph": Workflow,
  Areas: FolderKanban,
  Progress: ChartNoAxesCombined,
  "Orovi AI": MessageSquare,
};

/**
 * Mobile bottom navigation bar.
 *
 * Shows 5 primary destinations (per navigation.mobilePrimary).
 * Only renders on mobile (< md breakpoint).
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const items = navigation.mobilePrimary;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
      role="navigation"
    >
      <div className="relative flex min-h-16 items-center justify-between border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-card/80">
        {items.map((item) => {
          const Icon = iconMap[item.label];
          const isActive = isPathActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {Icon ? <Icon className="h-5 w-5" aria-hidden="true" /> : null}
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * Keyboard shortcuts help modal.
 * Opens with Cmd+Shift+? or from command palette.
 */
export interface KeyboardShortcut {
  keys: string;
  description: string;
  category?: string;
}

export const KEYBOARD_SHORTCUTS: KeyboardShortcut[] = [
  { keys: "⌘ K", description: "Open command palette", category: "Navigation" },
  { keys: "⌘ Shift C", description: "Quick capture", category: "Navigation" },
  { keys: "⌘ Shift ?", description: "Show keyboard shortcuts", category: "Navigation" },
  { keys: "G then D", description: "Go to Dashboard", category: "Go to..." },
  { keys: "G then G", description: "Go to Growth Graph", category: "Go to..." },
  { keys: "G then A", description: "Go to Areas", category: "Go to..." },
  { keys: "G then P", description: "Go to Progress", category: "Go to..." },
  { keys: "G then I", description: "Go to AI Chat", category: "Go to..." },
  { keys: "G then J", description: "Go to Journal", category: "Go to..." },
  { keys: "G then T", description: "Go to Tasks", category: "Go to..." },
  { keys: "G then F", description: "Go to Focus", category: "Go to..." },
  { keys: "N", description: "New task", category: "Create" },
  { keys: "Shift N", description: "New journal entry", category: "Create" },
  { keys: "/", description: "Focus search", category: "Create" },
  { keys: "Esc", description: "Close modal / cancel", category: "General" },
  { keys: "Enter", description: "Confirm / select", category: "General" },
];

export function KeyboardShortcutsHelp() {
  const [isOpen, setIsOpen] = useState(false);

  useHotkeys([["mod+shift+/", () => setIsOpen(true)]], true, { allowInInput: true });

  if (!isOpen) return null;

  const grouped = KEYBOARD_SHORTCUTS.reduce(
    (acc, shortcut) => {
      const cat = shortcut.category || "General";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(shortcut);
      return acc;
    },
    {} as Record<string, KeyboardShortcut[]>,
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm"
      onClick={() => setIsOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-elevation3 duration-200 animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <CardTitle id="shortcuts-title" className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-primary" aria-hidden="true" />
            Keyboard Shortcuts
          </CardTitle>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close shortcuts"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] space-y-6 overflow-y-auto">
          {Object.entries(grouped).map(([category, shortcuts]) => (
            <section key={category}>
              <Badge variant="outline" className="mb-3 text-xs">
                {category}
              </Badge>
              <div className="grid grid-cols-[auto_1fr] gap-3">
                {shortcuts.map((shortcut) => (
                  <div key={shortcut.keys} className="contents">
                    <kbd
                      className={cn(
                        "rounded bg-muted px-2 py-1 font-mono text-[11px] text-muted-foreground",
                        "self-center whitespace-nowrap",
                      )}
                    >
                      {shortcut.keys}
                    </kbd>
                    <span className="self-center text-sm text-foreground">
                      {shortcut.description}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-6 flex justify-end border-t border-border pt-4">
          <Button variant="ghost" size="sm" onClick={() => setIsOpen(false)}>
            Got it
          </Button>
        </div>
      </div>
    </div>
  );
}
