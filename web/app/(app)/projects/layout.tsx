import type { ReactNode } from "react";

/**
 * `/projects/*` — shared layout.
 *
 * The projects route family is rendered by each individual page
 * inside the `<ProjectShell>` chrome so the active tab can be
 * derived from the route. The layout only provides a page-shell
 * padding layer.
 */
export default function ProjectsLayout({ children }: { children: ReactNode }) {
  return <div className="page-shell flex flex-col gap-4">{children}</div>;
}
