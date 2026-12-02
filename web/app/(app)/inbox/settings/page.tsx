import { NotificationSettingsShell } from "./settings-interactive";
import { DEFAULT_NOTIFICATION_PREFS } from "@/lib/notifications";

/**
 * /inbox/settings server route.
 *
 * Loads default preferences from the deterministic fixture. When
 * the hub notification-preferences endpoint ships, this becomes
 * an awaited `fetchNotificationPreferences()` call wrapped in a
 * `<Suspense>` boundary (the existing
 * `web/app/(app)/settings/notifications/notifications-settings-client.tsx`
 * owns the full `/settings/notifications` page — distinct concern).
 */
export default function InboxSettingsPage(): React.ReactNode {
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <NotificationSettingsShell initial={DEFAULT_NOTIFICATION_PREFS} />
    </article>
  );
}
