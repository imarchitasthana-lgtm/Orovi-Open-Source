"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { Alert } from "@/components/ui/alert";
import { PageLoading } from "@/components/ui/loading-states";

export default function ConfirmationPage() {
  const { confirmEmail, finishSocialSignIn } = useAuth();
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const fragment = window.location.hash;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    // Remove credentials from the address bar immediately.
    window.history.replaceState(null, "", window.location.pathname);
    const result = params.has("error")
      ? Promise.reject(new Error("Sign-in was cancelled or could not be completed."))
      : code
        ? finishSocialSignIn(code)
        : confirmEmail(fragment);
    void result
      .then(() => router.replace("/onboarding"))
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : "We couldn't finish confirmation. Please try signing in.",
        );
      });
  }, [confirmEmail, finishSocialSignIn, router]);
  if (!error) return <PageLoading label="Confirming your account…" />;
  return (
    <div className="space-y-5">
      <Alert variant="destructive" title="Couldn't open your workspace">
        {error}
      </Alert>
      <Link href="/login" className="text-primary underline">
        Go to sign in
      </Link>
    </div>
  );
}
