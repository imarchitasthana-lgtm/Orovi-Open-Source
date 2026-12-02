"use client";

import type { ComponentType } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  Target,
  Workflow,
  ShieldCheck,
  ChartNoAxesCombined,
  Calendar,
  CheckCircle2,
  MessageSquare,
  BookOpen,
  BookMarked,
  Settings,
  HelpCircle,
  Plus,
  FileText,
  Repeat,
  Timer,
} from "lucide-react";
import { usePathname } from "next/navigation";

import { NavGroup, NavItem, NavSection } from "@/components/layout";
import { Separator } from "@/components/ui/separator";
import { navigation } from "@/config/navigation";
import { BrandMark } from "@/components/ui/brand-mark";

const iconMap: Record<string, ComponentType<{ className?: string }>> = {
  Capture: Plus,
  Notes: FileText,
  Habits: Repeat,
  Focus: Timer,
  "Getting started": HelpCircle,
  Today: LayoutDashboard,
  "Growth Graph": Workflow,
  Areas: FolderKanban,
  Progress: ChartNoAxesCombined,
  "Orovi AI": MessageSquare,
  "Weekly plan": Calendar,
  Calendar,
  Tasks: CheckCircle2,
  Chat: MessageSquare,
  Journal: BookOpen,
  Reading: BookMarked,
  Settings,
  Help: HelpCircle,
  Feedback: MessageSquare,
  AI: MessageSquare,
  Projects: FolderKanban,
  Goals: Target,
  Automations: Workflow,
  Privacy: ShieldCheck,
  Insights: ChartNoAxesCombined,
};

function iconFor(label: string): React.ReactNode {
  const Icon = iconMap[label];
  if (!Icon) return undefined;
  return <Icon className="h-5 w-5" aria-hidden="true" />;
}

/**
 * Sidebar chrome — rendered inside the AppShell sidebar.
 *
 * Kept as a separate client component so `app/(app)/layout.tsx`
 * can remain a server component.
 */
export function SidebarChrome() {
  const pathname = usePathname() ?? "";
  const inMore = navigation.secondary.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-4 py-4">
        <BrandMark size={28} className="text-foreground" />
        <span className="font-semibold tracking-tight text-foreground">Orovi</span>
      </div>

      <nav aria-label="Primary" className="flex flex-1 flex-col gap-6 px-3 py-2">
        <NavSection label="Primary">
          {navigation.primary.map((item) => (
            <NavItem key={item.href} href={item.href} icon={iconFor(item.label)}>
              {item.label}
            </NavItem>
          ))}
        </NavSection>

        <Separator className="bg-border/60" />

        <NavGroup
          key={inMore ? "active" : "collapsed"}
          title="More"
          collapsible
          defaultOpen={inMore}
        >
          <NavSection label="Secondary">
            {navigation.secondary.map((item) => (
              <NavItem key={item.href} href={item.href} icon={iconFor(item.label)}>
                {item.label}
              </NavItem>
            ))}
          </NavSection>
        </NavGroup>
      </nav>
    </div>
  );
}
