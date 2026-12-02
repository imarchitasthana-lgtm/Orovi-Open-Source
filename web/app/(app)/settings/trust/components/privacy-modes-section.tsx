"use client";

import { useEffect, useState } from "react";
import { Check, Globe, Shield, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-helpers";
import type { PrivacyPreferences } from "@/lib/api/privacy";
import { getPrivacyPreferences, updatePrivacyPreferences } from "@/lib/api/privacy";

import { SettingsCard } from "../../components/settings-card";

interface Mode {
  id: PrivacyPreferences["privacy_mode"];
  title: string;
  icon: React.ReactNode;
  description: string;
  consequences: string[];
  available: boolean;
}

const modes: Mode[] = [
  {
    id: "standard",
    title: "Standard Mode",
    icon: <Globe className="h-5 w-5" aria-hidden="true" />,
    description: "Allow AI memories from the sources you enable.",
    consequences: [
      "AI memories are formed from allowed sources.",
      "Conversations are saved to your account.",
      "You can review and delete anything later.",
    ],
    available: true,
  },
  {
    id: "private",
    title: "Memory Paused",
    icon: <Shield className="h-5 w-5" aria-hidden="true" />,
    description: "Pause AI memory creation and use. Conversations still save to your account.",
    consequences: [
      "Conversation history remains saved.",
      "No new memories are formed while this mode is active.",
      "Existing memories are kept but are not used by the AI.",
    ],
    available: true,
  },
  {
    id: "memory_disabled",
    title: "Memory Disabled",
    icon: <Smartphone className="h-5 w-5" aria-hidden="true" />,
    description: "Turn off AI memory entirely. Orovi will not form or use memories.",
    consequences: [
      "No new AI memories are created.",
      "Existing memories are hidden from the AI.",
      "Responses may feel less personalized.",
    ],
    available: true,
  },
];

/**
 * Privacy Modes section.
 *
 * Lets users choose a high-level privacy posture and understand the
 * consequences of each mode.
 */
export function PrivacyModesSection() {
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState<PrivacyPreferences["privacy_mode"]>();

  useEffect(() => {
    let cancelled = false;
    getPrivacyPreferences()
      .then((p) => {
        if (!cancelled) setActive(p.privacy_mode);
      })
      .catch(() => {
        if (!cancelled) setError("Unable to load privacy settings. Reload to try again.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelect = async (mode: PrivacyPreferences["privacy_mode"]) => {
    setSaving(true);
    setError(undefined);
    try {
      const updated = await updatePrivacyPreferences({ privacy_mode: mode });
      setActive(updated.privacy_mode);
      toast.success("Privacy mode updated");
    } catch {
      setError("Privacy settings were not saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!active && error) return <p role="alert">{error}</p>;

  if (!active) {
    return <p className="text-sm text-muted-foreground">Loading privacy modes...</p>;
  }

  return (
    <div className="space-y-6">
      {error ? <p role="alert">{error}</p> : null}
      <SettingsCard
        title="Privacy Modes"
        description="Choose a high-level posture. You can change this at any time."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modes.map((mode) => {
            const selected = active === mode.id;
            return (
              <div
                key={mode.title}
                className={`relative rounded-md border p-4 transition-colors ${
                  selected ? "bg-primary/10 border-primary" : "hover:bg-accent/20 border-border"
                } ${!mode.available ? "opacity-60" : ""}`}
              >
                {selected ? (
                  <div className="absolute right-3 top-3">
                    <Check className="h-5 w-5 text-primary" aria-hidden="true" />
                  </div>
                ) : null}
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                  {mode.icon}
                </div>
                <h3 className="text-sm font-medium text-foreground">{mode.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{mode.description}</p>
                <ul className="mt-3 space-y-1">
                  {mode.consequences.map((c) => (
                    <li key={c} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                      {c}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-4 w-full"
                  variant={selected ? "secondary" : "outline"}
                  size="sm"
                  disabled={saving || !mode.available || selected}
                  onClick={() => handleSelect(mode.id)}
                >
                  {!mode.available ? "Coming soon" : selected ? "Active" : "Select"}
                </Button>
              </div>
            );
          })}
        </div>
      </SettingsCard>
    </div>
  );
}
