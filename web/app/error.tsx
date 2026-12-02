"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function GlobalError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="orovi-main" className="bg-background">
      <ErrorState
        title="Something interrupted Orovi"
        description="Orovi hit an unexpected detour while preparing your view. Try again — your progress is preserved."
        onRetry={reset}
        retryLabel="Try again"
      />
    </main>
  );
}
