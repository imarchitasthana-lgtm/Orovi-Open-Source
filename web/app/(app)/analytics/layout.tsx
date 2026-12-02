import type { ReactNode } from "react";

/**
 * `/analytics` route family — shared layout.
 *
 * The analytics shell renders the period chip + navigation strip
 * + privacy disclosure; routes under `/analytics` compose their
 * own page bodies via the children slot.
 */
export default function AnalyticsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <div className="page-shell">{children}</div>;
}
