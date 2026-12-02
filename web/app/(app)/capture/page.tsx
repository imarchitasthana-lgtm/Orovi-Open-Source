import type { Metadata } from "next";

import { PageHeader } from "@/components/ui/page-header";

import CaptureInteractive from "./capture-interactive";

/**
 * `/capture` — omni composer endpoint.
 *
 * The page itself stays a server component so the auth guard and
 * any chrome above the form keep working unchanged. The form is
 * rendered via the parallel `capture-interactive.tsx` client
 * companion; nothing here depends on browser APIs so the server
 * can deliver the chrome + skeleton on first paint.
 *
 * Why a separate route instead of a sheet on every page:
 *   - Mobile thumb reach — `/capture` is one tap from the bottom
 *     nav's center FAB, with full-screen real estate for the
 *     composer + recent tray.
 *   - Deep-linkable — share links to a task or journal capture
 *     become routable; future on-arrival analytics can attribute.
 *   - Local-state first — no fetches on the boundary, no spinner
 *     while hooks hydrate.
 */
export const metadata: Metadata = {
  title: "Capture — Orovi",
  description: "Save a task, note, or journal reflection in one place.",
};

export default function CapturePage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pb-24 pt-2 md:px-8 md:pb-12">
      <PageHeader
        eyebrowLabel="Capture"
        title="What needs to be remembered?"
        description="Write it down, choose where it belongs, and save. You can organize the details later."
        className="pt-2"
      />
      <CaptureInteractive />
    </div>
  );
}
