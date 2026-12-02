"use client";

import React from "react";

import { NotificationSettingsCard } from "@/components/notifications";
import type { NotificationPreferences } from "@/lib/notifications";

/**
 * Client wrapper for the inbox settings card.
 *
 * Holds local prefs state so the toggles feel responsive even
 * before the hub endpoint ships. Once the B-53 endpoint lands,
 * this state becomes a TanStack Query cache:
 *
 *     const { data, mutate } = useUpdateNotificationPreferences();
 *
 * and the inline `setLocal` calls become `mutate({ prefs })`.
 */
export function NotificationSettingsShell({
  initial,
}: {
  initial: NotificationPreferences;
}) {
  const [prefs, setLocal] = React.useState<NotificationPreferences>(initial);

  return (
    <NotificationSettingsCard
      prefs={prefs}
      onChange={(next) => setLocal(next)}
    />
  );
}
