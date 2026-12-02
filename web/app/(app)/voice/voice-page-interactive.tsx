import Link from "next/link";
import { FeatureUnavailable } from "@/components/ui/feature-unavailable";

export function VoicePageInteractive() {
  return (
    <div className="space-y-4">
      <FeatureUnavailable
        title="Voice capture"
        description="Voice actions are not connected in this release. You can still capture a typed task, note, or reflection."
      />
      <Link href="/capture" className="inline-flex text-sm font-medium text-primary underline">
        Capture in writing
      </Link>
      <Link href="/chat" className="ml-4 inline-flex text-sm font-medium text-primary underline">
        Open AI chat
      </Link>
    </div>
  );
}
