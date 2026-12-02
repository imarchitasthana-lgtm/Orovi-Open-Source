import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/ui/page-header";
import { SidebarChrome } from "@/app/(app)/sidebar-chrome";
import { WorkspaceExample } from "@/components/marketing/workspace-example";

/** Dev-only visual fixture; never establishes auth or reads account data. */
export default function DesignPreviewPage() {
  if (process.env.NODE_ENV !== "development" || process.env.OROVI_DESIGN_PREVIEW !== "1")
    notFound();
  return (
    <AppShell
      topbar={<span className="text-sm text-muted-foreground">Visual review · sample data</span>}
      sidebar={<SidebarChrome />}
    >
      <PageHeader
        title="Your day, with room to breathe."
        description="Actual app layout and card components with sample content. Your account and data are untouched."
      />
      <WorkspaceExample showNavigation={false} />
    </AppShell>
  );
}
