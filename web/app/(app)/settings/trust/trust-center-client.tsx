"use client";

import {
  BookOpen,
  Download,
  Eye,
  LayoutDashboard,
  Lock,
  MemoryStick,
  Shield,
  Trash2,
  ToggleLeft,
} from "lucide-react";
import { useSearchParams } from "next/navigation";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { SettingsSection } from "../components/settings-section";
import { OverviewSection } from "./components/overview-section";
import { MemoryCenterSection } from "./components/memory-center-section";
import { MemoryControlsSection } from "./components/memory-controls-section";
import { DataDashboardSection } from "./components/data-dashboard-section";
import { ExportDataSection } from "./components/export-data-section";
import { DeleteDataSection } from "./components/delete-data-section";
import { TransparencySection } from "./components/transparency-section";
import { PrivacyModesSection } from "./components/privacy-modes-section";
import { PermissionsSection } from "./components/permissions-section";

const tabs = [
  { id: "overview", label: "Overview", icon: BookOpen },
  { id: "memory", label: "AI Memory", icon: MemoryStick },
  { id: "controls", label: "Controls", icon: ToggleLeft },
  { id: "data", label: "Data Dashboard", icon: LayoutDashboard },
  { id: "export", label: "Export", icon: Download },
  { id: "delete", label: "Delete", icon: Trash2 },
  { id: "transparency", label: "What Orovi Knows", icon: Eye },
  { id: "modes", label: "Privacy Modes", icon: Shield },
  { id: "permissions", label: "Permissions", icon: Lock },
];

const validTabs = new Set([
  "overview",
  "memory",
  "controls",
  "data",
  "export",
  "delete",
  "transparency",
  "modes",
  "permissions",
]);

function useInitialTab(): string {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab");
  return tab && validTabs.has(tab) ? tab : "overview";
}

/**
 * Trust & Privacy Center (client).
 *
 * Provides a tabbed interface so users can understand and control
 * what Orovi stores, remembers, and uses. Each tab is a focused
 * workspace that reuses the shared settings components.
 */
export function TrustCenterClient() {
  const initialTab = useInitialTab();

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Trust & Privacy Center"
        description="Understand what Orovi stores, control what the AI remembers, and manage your data."
      />

      <Tabs defaultValue={initialTab} className="w-full">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-y-2">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id}>
              <tab.icon className="mr-2 h-4 w-4" aria-hidden="true" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview">
          <OverviewSection />
        </TabsContent>
        <TabsContent value="memory">
          <MemoryCenterSection />
        </TabsContent>
        <TabsContent value="controls">
          <MemoryControlsSection />
        </TabsContent>
        <TabsContent value="data">
          <DataDashboardSection />
        </TabsContent>
        <TabsContent value="export">
          <ExportDataSection />
        </TabsContent>
        <TabsContent value="delete">
          <DeleteDataSection />
        </TabsContent>
        <TabsContent value="transparency">
          <TransparencySection />
        </TabsContent>
        <TabsContent value="modes">
          <PrivacyModesSection />
        </TabsContent>
        <TabsContent value="permissions">
          <PermissionsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
