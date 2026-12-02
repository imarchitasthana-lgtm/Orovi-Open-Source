import type { ReactNode } from "react";

/** `/projects/[id]/*` — shared layout. */
export default function ProjectIdLayout({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-6">{children}</div>;
}
