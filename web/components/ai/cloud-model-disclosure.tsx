import { Cloud } from "lucide-react";
import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function CloudModelDisclosure({ compact = false }: { compact?: boolean }) {
  return (
    <Alert className={compact ? "py-2.5" : undefined}>
      <AlertTitle className="flex items-center gap-2">
        <Cloud className="h-4 w-4" aria-hidden="true" />
        How Orovi uses cloud AI
      </AlertTitle>
      <AlertDescription>
        Your messages and allowed context are sent to the configured AI provider.
        {compact
          ? " Providers may retain or train on that data. "
          : " Providers may retain or use it for training under their policies and settings. Orovi cannot inspect or control their internal copies, although your saved Orovi records may remain in our systems. "}
        <Link href="/settings/privacy" className="underline underline-offset-4">
          Manage memory and privacy
        </Link>
        .
      </AlertDescription>
    </Alert>
  );
}
