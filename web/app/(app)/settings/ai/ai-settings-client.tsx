"use client";

import { useEffect, useState } from "react";
import { Cloud, CloudOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ShowCompanionButton } from "@/components/companion/ovi-companion";
import { CloudModelDisclosure } from "@/components/ai";
import { getAiSettings, type AISettings } from "@/lib/api/ai-settings";
import { PersonalKeySettings } from "./personal-key-settings";
import { SettingsCard } from "../components/settings-card";
import { SettingsSection } from "../components/settings-section";
import { TogglePreference } from "../components/toggle-preference";
import { usePreferenceSave } from "../hooks/use-preference-save";

export function AiSettingsClient() {
  const [settings, setSettings] = useState<AISettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const memory = usePreferenceSave({ initialValue: true, label: "Show memory" });

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    getAiSettings(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setSettings(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="space-y-6">
      <SettingsSection
        title="AI Preferences"
        description="Get help planning, reflecting, and choosing your next step. Orovi uses cloud AI."
      />
      <SettingsCard title="Your assistant" description="AI needs an internet connection.">
        {loading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Checking AI availability…
          </p>
        ) : error ? (
          <div role="alert" className="space-y-3">
            <p className="text-sm text-destructive">Could not check AI availability.</p>
            <Button variant="outline" size="sm" onClick={() => setAttempt((value) => value + 1)}>
              Try again
            </Button>
          </div>
        ) : settings?.cloud_ai_enabled ? (
          <div className="flex items-start gap-3">
            <Cloud className="mt-0.5 h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium">Cloud AI is configured</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {settings.active_model.replace(/^cloud:/, "")}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <CloudOff className="mt-0.5 h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium">AI is unavailable</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Your tasks, calendar, and journal are still available. AI will be ready when the
                service is configured.
              </p>
            </div>
          </div>
        )}
      </SettingsCard>
      <PersonalKeySettings onChanged={() => setAttempt((value) => value + 1)} />
      <SettingsCard title="Meet Ovi" description="A small guide for your goals, week, and next step.">
        <p className="mb-4 text-sm text-muted-foreground">
          Ovi stays in the corner until you need help. Guides work without AI; conversations use
          the provider and context you choose. You can hide Ovi for a visit and bring it back here.
        </p>
        <ShowCompanionButton />
      </SettingsCard>
      <CloudModelDisclosure />
      <SettingsCard
        title="Memory"
        description="Choose whether saved memories can help personalize responses."
      >
        <TogglePreference
          label="Show memory"
          description="Let the assistant reference memories you have allowed Orovi to save."
          checked={memory.value}
          onCheckedChange={memory.setValue}
          status={memory.status}
        />
      </SettingsCard>
    </div>
  );
}
