"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Captures the `beforeinstallprompt` event and exposes a method to
 * trigger the browser's install UI.
 *
 * Phase 10.2 uses this in the install-prompt component. The event is
 * intentionally not fired on all platforms (notably iOS), so the
 * consumer must gracefully degrade to manual install instructions.
 */
export interface InstallPromptState {
  /** Whether the browser supports the install prompt and it is available. */
  canInstall: boolean;
  /** Whether the app is already installed and running in standalone/display mode. */
  isInstalled: boolean;
  /** Call to show the browser install prompt. Resolves to true if the user accepted. */
  prompt: () => Promise<boolean>;
  /** Dismiss the in-app install banner until the next session. */
  dismiss: () => void;
  /** Whether the user dismissed the in-app banner this session. */
  dismissed: boolean;
}

export function useInstallPrompt(): InstallPromptState {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isInstalled =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isInstalled) return;

    const onBeforeInstall = (e: BeforeInstallPromptEvent) => {
      e.preventDefault();
      setEvent(e);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall as EventListener);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall as EventListener);
  }, []);

  const prompt = useCallback(async () => {
    if (!event) return false;
    event.prompt();
    const result = await event.userChoice;
    if (result.outcome === "accepted") {
      setEvent(null);
      return true;
    }
    return false;
  }, [event]);

  const dismiss = useCallback(() => setDismissed(true), []);

  const isInstalled =
    (typeof window !== "undefined" &&
      (window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true)) ||
    false;

  return {
    canInstall: !!event && !isInstalled && !dismissed,
    isInstalled,
    prompt,
    dismiss,
    dismissed,
  };
}

/**
 * Minimal type shim for the non-standard BeforeInstallPromptEvent.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}
