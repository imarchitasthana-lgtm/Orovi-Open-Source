import { FeatureUnavailable } from "@/components/ui/feature-unavailable";

export function NotificationsSettingsClient() {
  return (
    <FeatureUnavailable
      title="Notifications"
      description="Browser alerts, email summaries, scheduled reminders, and notification sounds are not available in this release. Your in-app notification inbox remains available from the bell in the top bar."
    />
  );
}
