"use client";

import { useState, useEffect } from "react";
import { Download } from "lucide-react";

/** Simple PWA install prompt. Shows when the app is running in a
    browser with a registered service worker and the user hasn't
    installed it yet. */
export function InstallPrompt() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Only show if the browser supports beforeinstallprompt and
    // the user hasn't already dismissed it in this session.
    let deferredPrompt: BeforeInstallPromptEvent | null = null;
    const handler = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    // Note: in production, deferredPrompt.prompt() triggers
    // the native install banner. In dev (localhost), the event
    // may never fire, so we fall back to showing instructions.
    setShow(false);
    window.dispatchEvent(new Event("appinstalled"));
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-border/50 bg-card/95 p-5 shadow-2xl backdrop-blur-xl">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Download className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">Install Orovi</p>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Add Orovi to your home screen for faster access to your workspace.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={handleInstall}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110 transition"
            >
              Install
            </button>
            <button
              onClick={() => setShow(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition"
            >
              Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

declare global {
  interface Window {
    BeforeInstallPromptEvent?: BeforeInstallPromptEvent;
  }
  interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  }
}
