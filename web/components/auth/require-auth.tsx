"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, type ReactNode } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { PageLoading } from "@/components/ui/loading-states";

/**
 * `<RequireAuth>` — client-side guard for authenticated routes.
 *
 * Renders a loading state while the auth store hydrates from
 * localStorage, then redirects to `/login` if no principal exists.
 *
 * Why a client guard (and not Next.js middleware):
 *   - Tokens are stored in `localStorage` in Phase 1.2; middleware
 *     cannot read `localStorage`.
 *   - A future Phase can move tokens to HTTP-only cookies and replace
 *     this with a server redirect in `app/(app)/layout.tsx`.
 *
 * The guard intentionally does NOT block on a network call to
 * `/auth/me`; that validation is a feature of Phase 1.5.
 */
export interface RequireAuthProps {
  children: ReactNode;
  /** Route to send unauthenticated users. */
  fallback?: string;
}

export function RequireAuth({ children, fallback = "/login" }: RequireAuthProps) {
  const { principal, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !principal) {
      router.push(fallback);
    }
  }, [ready, principal, router, fallback]);

  if (!ready || !principal) {
    return (
      <PageLoading
        label="Checking your session…"
        description="Orovi is making sure you're signed in."
      />
    );
  }

  return <Fragment key={principal.profile_id}>{children}</Fragment>;
}
