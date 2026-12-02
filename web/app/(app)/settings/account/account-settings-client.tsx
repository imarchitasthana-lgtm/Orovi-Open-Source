"use client";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { isUserPrincipal } from "@/lib/auth/principals";

import { PlaceholderCard } from "../components/placeholder-card";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";

/**
 * Account settings (client).
 *
 * Provides account-level actions that are owned by the authentication
 * layer. Sign out works today; subscription and device management need
 * backend endpoints.
 */
export function AccountSettingsClient() {
  const { principal, signOut } = useAuth();
  const email = isUserPrincipal(principal) ? principal.email : null;

  return (
    <div className="space-y-6">
      <SettingsSection title="Account" description="Manage your account status and session." />

      <SettingsCard title="Status" description="A quick overview of this account.">
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            {isUserPrincipal(principal) ? "User account" : "Device account"}
          </p>
          {email ? <p className="text-sm text-muted-foreground">{email}</p> : null}
          {principal ? (
            <p className="text-xs text-muted-foreground">Profile ID: {principal.profile_id}</p>
          ) : null}
        </div>
      </SettingsCard>

      <PlaceholderCard
        title="Subscription"
        description="Your current plan and billing details."
        feedbackId="B-52"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Free plan</p>
            <p className="text-xs text-muted-foreground">Subscription management is coming soon.</p>
          </div>
          <Button disabled variant="secondary">
            Manage subscription
          </Button>
        </div>
      </PlaceholderCard>

      <SettingsCard
        title="Session"
        description="End your current session on this device. You will need to sign in again."
      >
        <Button variant="outline" onClick={signOut}>
          Sign out
        </Button>
      </SettingsCard>
    </div>
  );
}
