import type { ReactNode } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { Container, Section } from "@/components/layout";

import { SettingsSidebar } from "./components/settings-sidebar";

/**
 * Settings workspace layout.
 *
 * Tablet-optimized two-column layout: a fixed-width left rail for
 * category navigation and a scrollable right pane for the active
 * settings page. All child pages are server components by default.
 */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <Container className="py-6">
      <Section density="comfortable">
        <PageHeader
          title="Settings"
          description="The essentials for making Orovi feel like yours."
        />
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">
            <SettingsSidebar />
          </aside>
          <div className="min-w-0">{children}</div>
        </div>
      </Section>
    </Container>
  );
}
