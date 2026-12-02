"use client";

import { Button } from "@/components/ui/button";

interface SettingsErrorProps {
  error: Error;
  reset: () => void;
}

/**
 * Settings workspace error boundary.
 *
 * Provides a calm, recoverable error surface with a retry action.
 */
export default function SettingsError({ error, reset }: SettingsErrorProps) {
  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-destructive">
      <h2 className="mb-2 text-lg font-semibold">Couldn’t load settings</h2>
      <p className="mb-4 text-sm">
        Something went wrong while loading this settings page. Try again or come back later.
      </p>
      {process.env.NODE_ENV === "development" ? (
        <pre className="mb-4 max-h-32 overflow-auto rounded bg-destructive/20 p-2 text-xs">
          {error.message}
        </pre>
      ) : null}
      <Button onClick={reset} variant="outline">
        Try again
      </Button>
    </div>
  );
}
