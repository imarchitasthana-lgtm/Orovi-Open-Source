"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { PageLoading } from "@/components/ui/loading-states";
import { Shield } from "lucide-react";

/**
 * `<RequireAdmin>` — client-side guard for admin-only routes.
 * 
 * Renders a loading state while the auth store hydrates, then redirects
 * to `/dashboard` if the user is not an admin.
 * 
 * The Principal.role field comes from the hub's `/auth/me` endpoint and
 * mirrors the `profiles.role` column (member | admin).
 */
export interface RequireAdminProps {
  children: ReactNode;
  /** Route to send non-admin users. */
  fallback?: string;
}

export function RequireAdmin({ children, fallback = "/dashboard" }: RequireAdminProps) {
  const { principal, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && (!principal || principal.kind !== "user" || principal.role !== "admin")) {
      router.push(fallback);
    }
  }, [ready, principal, router, fallback]);

  if (!ready) {
    return (
      <PageLoading
        label="Checking admin access…"
        description="Orovi is verifying your admin privileges."
      />
    );
  }

  if (!principal || principal.kind !== "user" || principal.role !== "admin") {
    return (
      <PageLoading
        label="Admin access required"
        description="This page is only accessible to administrators."
      />
    );
  }

  return <>{children}</>;
}