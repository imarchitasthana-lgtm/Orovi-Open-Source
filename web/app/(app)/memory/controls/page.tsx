import type { Metadata } from "next";

import { MemoryControlsInteractive } from "./controls-interactive";

/**
 * Memory Center — controls.
 *
 * Privacy-first surface. The PRIMARY block is the privacy-mode
 * preset radio cards. Below them, a row of "weightier" actions
 * the user can take — exporting data and clearing every memory
 * Orovi has. These are stubbed for now; the live hook ships the
 * interactive updates once the hub endpoint lands.
 *
 * `MemoryControlsInteractive` is the client component that owns
 * the radio selection state. The server shell renders the
 * surrounding chrome + action row.
 */
export const metadata: Metadata = {
  title: "Memory controls · Orovi",
  description:
    "The privacy mode presets and the controls that own every fact Orovi has learned about you.",
};

export default function MemoryControlsPage() {
  return <MemoryControlsInteractive initialMode="standard" />;
}
