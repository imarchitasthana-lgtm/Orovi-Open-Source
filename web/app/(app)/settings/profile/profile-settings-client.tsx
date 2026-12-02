"use client";

import { useAuth } from "@/components/providers/auth-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isUserPrincipal } from "@/lib/auth/principals";

import { PlaceholderCard } from "../components/placeholder-card";
import { SelectPreference } from "../components/select-preference";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";
import { usePreferenceSave } from "../hooks/use-preference-save";

/**
 * Profile settings (client).
 *
 * Displays the authenticated principal and editable profile fields.
 * Backend persistence is stubbed; B-52 and B-63 provide the required
 * endpoints.
 */
export function ProfileSettingsClient() {
  const { principal } = useAuth();
  const name = isUserPrincipal(principal) ? principal.display_name ?? "User" : principal?.device_name ?? "Device";
  const email = isUserPrincipal(principal) ? principal.email : null;

  const language = usePreferenceSave({
    initialValue: "en-US",
    label: "Language",
    delay: 600,
  });
  const timezone = usePreferenceSave({
    initialValue: "America/New_York",
    label: "Timezone",
    delay: 600,
  });
  const dateFormat = usePreferenceSave({
    initialValue: "MM/DD/YYYY",
    label: "Date format",
    delay: 600,
  });

  return (
    <div className="space-y-6">
      <SettingsSection
        title="Profile"
        description="Information about who you are in Orovi and how dates and language are presented."
      />

      <div className="flex items-center gap-4">
        <Avatar name={name} size="lg" />
        <div>
          <p className="text-lg font-semibold text-foreground">{name}</p>
          {email ? <p className="text-sm text-muted-foreground">{email}</p> : null}
          {principal ? (
            <p className="text-xs text-muted-foreground">
              {isUserPrincipal(principal) ? "User account" : "Device account"}
            </p>
          ) : null}
        </div>
      </div>

      <SettingsCard
        title="Display name"
        description="Choose the name shown throughout Orovi. This is visible to you and your household."
      >
        <div className="space-y-3">
          <Label htmlFor="display-name">Display name</Label>
          <Input id="display-name" defaultValue={name} placeholder="Display name" />
          <p className="text-xs text-muted-foreground">Changes require a backend profile endpoint (B-52).</p>
        </div>
      </SettingsCard>

      <PlaceholderCard
        title="Username"
        description="A unique username you can share with others."
        feedbackId="B-52"
      >
        <div className="space-y-3">
          <Label htmlFor="username">Username</Label>
          <Input id="username" placeholder="username" disabled />
        </div>
      </PlaceholderCard>

      <PlaceholderCard
        title="Region & Language"
        description="Configure how dates, times, and copy are presented."
        feedbackId="B-63"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectPreference
            label="Language"
            value={language.value}
            onValueChange={language.setValue}
            status={language.status}
            options={[
              { value: "en-US", label: "English (US)" },
              { value: "en-GB", label: "English (UK)" },
              { value: "es", label: "Español" },
              { value: "fr", label: "Français" },
            ]}
          />
          <SelectPreference
            label="Timezone"
            value={timezone.value}
            onValueChange={timezone.setValue}
            status={timezone.status}
            options={[
              { value: "America/New_York", label: "America/New_York" },
              { value: "America/Chicago", label: "America/Chicago" },
              { value: "America/Denver", label: "America/Denver" },
              { value: "America/Los_Angeles", label: "America/Los_Angeles" },
              { value: "UTC", label: "UTC" },
            ]}
          />
          <SelectPreference
            label="Date format"
            value={dateFormat.value}
            onValueChange={dateFormat.setValue}
            status={dateFormat.status}
            options={[
              { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
              { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
              { value: "YYYY-MM-DD", label: "YYYY-MM-DD" },
            ]}
          />
        </div>
      </PlaceholderCard>

      <PlaceholderCard
        title="Account Status"
        description="Current plan and subscription details."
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
    </div>
  );
}
