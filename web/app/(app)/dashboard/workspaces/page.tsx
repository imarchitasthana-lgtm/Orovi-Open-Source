import { WorkspacesClient } from "./workspaces-client";

/**
 * `/dashboard/workspaces` — workspaces editor.
 *
 * Lets the user add, rename, remove, and reorder workspaces and
 * tweak the widget set each workspace contains. Phase-1 of the
 * personalization meta-layer — the entry point for "design my
 * dashboard".
 */
export default function DashboardWorkspacesPage() {
  return <WorkspacesClient />;
}
