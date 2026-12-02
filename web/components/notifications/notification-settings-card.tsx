import { ShieldOff, Clock, Sparkles, Bell } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import type {
  AiPermission,
  CommunicationStyle,
  NotificationKind,
  NotificationPreferences,
} from "@/lib/notifications";
import {
  AI_PERMISSION_LABEL,
  COMMUNICATION_STYLE_LABEL,
  NOTIFICATION_KIND_LABEL,
} from "@/lib/notifications";

/**
 * NotificationSettingsCard — preferences editor for the inbox.
 *
 * Server-renderable shell. Mutation is a TODO until the hub
 * notification-preferences endpoint (B-53) lands — the card
 * always renders the current `NotificationPreferences` from
 * props, never owns state.
 *
 * Every toggle group uses chips or render-only radios. There's
 * no colour-alone; each toggle pairs label + selected state.
 */
export function NotificationSettingsCard({
  prefs,
  onChange,
  className,
}: {
  prefs: NotificationPreferences;
  onChange?: (next: NotificationPreferences) => void;
  className?: string;
}) {
  const disabled = onChange === undefined;

  return (
    <section
      className={cn("rounded-2xl border border-border bg-card p-6 shadow-sm", className)}
      aria-label="Notification settings"
    >
      <header>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Settings</p>
        <h2 className="mt-1 text-xl font-medium text-foreground">Notification preferences</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Mutations queue locally until the hub preferences endpoint ships.
        </p>
      </header>

      <SettingsSection
        icon={<Bell className="h-4 w-4" aria-hidden />}
        title="Kinds"
        description="Which notifications Orovi may surface."
      >
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {(Object.keys(NOTIFICATION_KIND_LABEL) as NotificationKind[]).map((kind) => {
            const enabled = prefs.enabled_kinds.includes(kind);
            return (
              <KindChip
                key={kind}
                kind={kind}
                enabled={enabled}
                disabled={disabled}
                onToggle={() => toggleKindInSet(prefs, kind, onChange)}
              />
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection
        icon={<Clock className="h-4 w-4" aria-hidden />}
        title="Quiet hours"
        description={
          prefs.quiet_hours
            ? `${prefs.quiet_hours.start_hour_local}:00 → ${prefs.quiet_hours.end_hour_local}:00 in ${prefs.quiet_hours.timezone}`
            : "Quiet hours not configured."
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={cn(
              "border-border",
              prefs.allow_urgency_break_through
                ? "bg-primary/15 text-primary border-primary/30"
                : "bg-muted text-muted-foreground",
            )}
          >
            {prefs.allow_urgency_break_through
              ? "Urgency may break through"
              : "Quiet hours are absolute"}
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => patchPrefs(prefs, "allow_urgency_break_through", !prefs.allow_urgency_break_through, onChange)}
          >
            Toggle break-through
          </Button>
        </div>
      </SettingsSection>

      <SettingsSection
        icon={<Sparkles className="h-4 w-4" aria-hidden />}
        title="Daily briefing & evening review"
        description="When Orovi's morning and night surfaces appear."
      >
        <div className="flex flex-wrap items-center gap-2">
          <SettingChip
            label="Daily briefing"
            enabled={prefs.daily_briefing_enabled}
            disabled={disabled}
            onToggle={() => patchPrefs(prefs, "daily_briefing_enabled", !prefs.daily_briefing_enabled, onChange)}
          />
          <SettingChip
            label="Evening review"
            enabled={prefs.evening_review_enabled}
            disabled={disabled}
            onToggle={() => patchPrefs(prefs, "evening_review_enabled", !prefs.evening_review_enabled, onChange)}
          />
        </div>
      </SettingsSection>

      <SettingsSection
        icon={<ShieldOff className="h-4 w-4" aria-hidden />}
        title="Communication style"
        description="How Orovi phrases insights and reminders."
      >
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(COMMUNICATION_STYLE_LABEL) as CommunicationStyle[]).map((style) => (
            <SettingChip
              key={style}
              label={COMMUNICATION_STYLE_LABEL[style]}
              enabled={prefs.communication_style === style}
              disabled={disabled}
              onToggle={() => patchPrefs(prefs, "communication_style", style, onChange)}
            />
          ))}
        </div>
      </SettingsSection>

      <SettingsSection
        icon={<Sparkles className="h-4 w-4" aria-hidden />}
        title="AI permission"
        description={AI_PERMISSION_LABEL[prefs.ai_permission]}
      >
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(AI_PERMISSION_LABEL) as AiPermission[]).map((permission) => (
            <SettingChip
              key={permission}
              label={AI_PERMISSION_LABEL[permission].split(" — ")[0] ?? permission}
              enabled={prefs.ai_permission === permission}
              disabled={disabled}
              onToggle={() => patchPrefs(prefs, "ai_permission", permission, onChange)}
            />
          ))}
        </div>
      </SettingsSection>

      <p className="mt-4 text-xs italic text-muted-foreground">
        TODO: hook this card up to the hub notification-preferences endpoint (B-53)
        once that surfaces, replacing the local-only state in
        <code>web/app/(app)/settings/notifications/notifications-settings-client.tsx</code>.
      </p>
    </section>
  );
}

function SettingsSection({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-4 border-t border-border pt-4">
      <header className="flex items-start gap-2 text-xs text-muted-foreground">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
          {icon}
        </span>
        <div>
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </header>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function KindChip({
  kind,
  enabled,
  disabled,
  onToggle,
}: {
  kind: NotificationKind;
  enabled: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      variant={enabled ? "default" : "ghost"}
      size="sm"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={enabled}
      className={cn(!enabled && "text-muted-foreground")}
    >
      {NOTIFICATION_KIND_LABEL[kind]}
      <span className="sr-only">{enabled ? "enabled" : "disabled"}</span>
    </Button>
  );
}

function SettingChip({
  label,
  enabled,
  disabled,
  onToggle,
}: {
  label: string;
  enabled: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      variant={enabled ? "default" : "outline"}
      size="sm"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={enabled}
    >
      {label}
    </Button>
  );
}

// --- Mutation helpers — pure, return a fresh `NotificationPreferences`. ---

/**
 * Collapsed patcher: every simple toggler in the card UI uses
 * this one helper. The only outlier is `enabled_kinds`, which
 * is an array-of-`NotificationKind` set and lives in
 * `toggleKindInSet` below.
 */
function patchPrefs<K extends keyof NotificationPreferences>(
  prefs: NotificationPreferences,
  key: K,
  value: NotificationPreferences[K],
  onChange?: (next: NotificationPreferences) => void,
): void {
  onChange?.({ ...prefs, [key]: value });
}

function toggleKindInSet(
  prefs: NotificationPreferences,
  kind: NotificationKind,
  onChange?: (next: NotificationPreferences) => void,
): void {
  const set = new Set(prefs.enabled_kinds);
  if (set.has(kind)) set.delete(kind);
  else set.add(kind);
  patchPrefs(prefs, "enabled_kinds", Array.from(set), onChange);
}
