import type { ReactNode } from "react";

/**
 * /inbox layout — server-rendered shell.
 *
 * The inbox shell composes the briefing + review + trays from
 * the universal proactive-notification intelligence layer.
 * No client-state here; layouts are server-only.
 */
export default function InboxLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8 lg:py-10">
      {children}
    </div>
  );
}
