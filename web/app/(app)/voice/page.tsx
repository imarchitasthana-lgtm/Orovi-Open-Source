import type { Metadata } from "next";

import { VoicePageInteractive } from "./voice-page-interactive";

/**
 * `/voice` — dedicated voice AI experience.
 *
 * The full surface where thinking out loud and dictating replace
 * typing as the primary input. Page-level state owns the overlay
 * open/closed flag; the client component owns the session.
 */
export const metadata: Metadata = {
  title: "Voice · Orovi",
  description: "Voice actions are not available in this release. Use typed capture instead.",
};

export default function VoicePage() {
  return <VoicePageInteractive />;
}
