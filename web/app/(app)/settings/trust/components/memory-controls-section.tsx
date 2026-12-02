"use client";

import { useEffect, useState } from "react";
import { Download, Moon, ShieldAlert, Trash2 } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  clearAllMemories,
  getPrivacyPreferences,
  requestExport,
  updatePrivacyPreferences,
  type PrivacyPreferences,
} from "@/lib/api/privacy";
import { toast } from "@/components/ui/toast-helpers";

import { SettingsCard } from "../../components/settings-card";
import { TogglePreference } from "../../components/toggle-preference";

function usePrivacyPreferences() {
  const [error, setError] = useState<string>();
  const [prefs, setPrefs] = useState<PrivacyPreferences | null>(null);
  const [savingKey, setSavingKey] = useState<keyof PrivacyPreferences | null>(null);

  useEffect(() => {
    let cancelled = false;
    getPrivacyPreferences()
      .then((p) => {
        if (!cancelled) setPrefs(p);
      })
      .catch(() => {
        if (!cancelled) setError("Unable to load memory settings. Reload to try again.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const update = async (key: keyof PrivacyPreferences, value: boolean | string) => {
    if (!prefs) return;
    setSavingKey(key);
    const next = { ...prefs, [key]: value } as PrivacyPreferences;
    setPrefs(next);
    try {
      const saved = await updatePrivacyPreferences({ [key]: value });
      setPrefs(saved);
      toast.success(`${labelForKey(key)} saved`);
    } catch {
      setPrefs(prefs);
      toast.error(`${labelForKey(key)} could not be saved`);
    } finally {
      setSavingKey(null);
    }
  };

  return { prefs, savingKey, update, error };
}

function labelForKey(key: keyof PrivacyPreferences): string {
  const labels: Record<string, string> = {
    ai_memory_enabled: "AI memory",
    remember_conversations: "Remember conversations",
    remember_journal_entries: "Remember journal entries",
    remember_reading_activity: "Remember reading activity",
    remember_completed_tasks: "Remember completed tasks",
    remember_goals: "Remember goals",
    private_conversations_default: "Private conversations by default",
    incognito_sessions_enabled: "Incognito AI sessions",
    temporary_chat_default: "Temporary chat by default",
    privacy_mode: "Privacy mode",
  };
  return labels[key] ?? key;
}

/**
 * Memory Controls section.
 *
 * Fine-grained toggles for what Orovi is allowed to remember.
 */
export function MemoryControlsSection() {
  const { prefs, savingKey, update, error } = usePrivacyPreferences();

  if (!prefs && error) return <p role="alert">{error}</p>;

  if (!prefs) {
    return <p className="text-sm text-muted-foreground">Loading preferences...</p>;
  }

  return (
    <div className="space-y-6">
      <SettingsCard
        title="AI Memory"
        description="The master switch for AI memory. When off, saved AI memories are not formed or used."
      >
        <TogglePreference
          label="Enable AI memory"
          description="Allow Orovi to form memories that personalize the assistant."
          checked={prefs.ai_memory_enabled}
          onCheckedChange={(checked) => update("ai_memory_enabled", checked)}
          disabled={savingKey === "ai_memory_enabled"}
        />
        {!prefs.ai_memory_enabled ? (
          <Alert variant="default" className="mt-4" title="AI memory is off">
            The assistant can still use the context of your current request. Saved AI memories are
            not used.
          </Alert>
        ) : null}
      </SettingsCard>

      <SettingsCard
        title="What to remember"
        description="Choose which sources Orovi can learn from."
      >
        <TogglePreference
          label="Remember conversations"
          description="Use chat history to personalize responses."
          checked={prefs.remember_conversations}
          onCheckedChange={(checked) => update("remember_conversations", checked)}
          disabled={savingKey === "remember_conversations"}
        />
        <TogglePreference
          label="Remember journal entries"
          description="Learn routines, habits, and reflections from journal content."
          checked={prefs.remember_journal_entries}
          onCheckedChange={(checked) => update("remember_journal_entries", checked)}
          disabled={savingKey === "remember_journal_entries"}
        />
        <TogglePreference
          label="Remember completed tasks"
          description="Use task history to understand priorities and habits."
          checked={prefs.remember_completed_tasks}
          onCheckedChange={(checked) => update("remember_completed_tasks", checked)}
          disabled={savingKey === "remember_completed_tasks"}
        />
        <TogglePreference
          label="Remember goals"
          description="Use active goals to align suggestions."
          checked={prefs.remember_goals}
          onCheckedChange={(checked) => update("remember_goals", checked)}
          disabled={savingKey === "remember_goals"}
        />
      </SettingsCard>

      <SettingsCard
        title="Conversation history"
        description="Conversations are saved to your account in this release."
      >
        <p className="text-sm text-muted-foreground">
          Temporary and incognito conversations are not available. Turning off AI memory does not
          stop conversation storage. Delete conversations from your chat history when needed.
        </p>
      </SettingsCard>

      <SettingsCard
        title="AI memory actions"
        description="Export or remove every AI memory. Removing memories is permanent and cannot be undone."
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await requestExport("memories", "json");
                toast.success("Memory export requested", {
                  description: "You will be notified when it is ready.",
                });
              } catch {
                toast.error("Memory export failed", {
                  description: "Could not request the export right now. Please try again.",
                });
              }
            }}
          >
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            Export all memories
          </Button>
          <Button
            variant="outline"
            className="hover:bg-destructive/10 text-destructive hover:text-destructive"
            onClick={async () => {
              // In a real implementation, show a typed confirmation dialog first.
              try {
                await clearAllMemories();
                toast.success("All AI memories cleared", {
                  description: "Saved AI memories have been removed.",
                });
              } catch {
                toast.error("Could not clear memories", {
                  description: "Please try again later.",
                });
              }
            }}
          >
            <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
            Clear all memories
          </Button>
        </div>
      </SettingsCard>

      <SettingsCard
        title="Privacy mode"
        description="A single setting that reflects how you want to use Orovi."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => update("privacy_mode", "standard")}
            className={`rounded-md border p-4 text-left transition-colors ${
              prefs.privacy_mode === "standard"
                ? "bg-primary/10 border-primary"
                : "hover:bg-accent/20 border-border"
            }`}
          >
            <div className="flex items-center gap-2">
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">Standard</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Balanced memory and privacy. The AI learns from your activity.
            </p>
          </button>
          <button
            type="button"
            onClick={() => update("privacy_mode", "private")}
            className={`rounded-md border p-4 text-left transition-colors ${
              prefs.privacy_mode === "private"
                ? "bg-primary/10 border-primary"
                : "hover:bg-accent/20 border-border"
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">Memory paused</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Memory is paused. Conversation history is still saved.
            </p>
          </button>
          <button
            type="button"
            onClick={() => update("privacy_mode", "memory_disabled")}
            className={`rounded-md border p-4 text-left transition-colors ${
              prefs.privacy_mode === "memory_disabled"
                ? "bg-primary/10 border-primary"
                : "hover:bg-accent/20 border-border"
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span className="text-sm font-medium text-foreground">Memory off</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              AI memory is disabled. No new memories are formed.
            </p>
          </button>
        </div>
      </SettingsCard>
    </div>
  );
}
