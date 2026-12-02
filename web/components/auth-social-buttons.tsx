"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSocialProviders, startSocialSignIn } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";

export function AuthSocialButtons({ allowed = true }: { allowed?: boolean }) {
  const providers = useQuery({
    queryKey: ["auth", "social-providers"],
    queryFn: ({ signal }) => getSocialProviders(signal),
    staleTime: 60000,
    retry: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function start(provider: "google" | "apple") {
    setBusy(true);
    setError(null);
    try {
      window.location.assign(await startSocialSignIn(provider));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn't start sign-in. Try again.");
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {(["google", "apple"] as const).map((provider) => (
          <Button
            key={provider}
            type="button"
            variant="outline"
            disabled={!allowed || !providers.data?.[provider] || busy}
            onClick={() => void start(provider)}
          >
            Continue with {provider === "google" ? "Google" : "Apple"}
            {providers.data && !providers.data[provider] ? " · unavailable" : ""}
          </Button>
        ))}
      </div>
      {!allowed && (
        <p className="text-xs text-muted-foreground">
          Confirm the agreement above to continue with Google or Apple.
        </p>
      )}
      {providers.error && (
        <p className="text-xs text-muted-foreground">
          Couldn't check social sign-in availability. Email is still available.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
