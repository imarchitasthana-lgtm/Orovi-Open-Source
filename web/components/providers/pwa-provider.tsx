"use client";

import type { ReactNode } from "react";

import { InstallPrompt } from "@/components/ui/install-prompt";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { useServiceWorker } from "@/hooks/use-service-worker";

/**
 * `<PWAProvider>` — wires PWA runtime concerns.
 *
 * Registers the service worker, renders the global offline banner,
 * and surfaces the browser install prompt. It does not implement
 * offline synchronization; that remains backend-owned.
 */
export function PWAProvider({ children }: { children: ReactNode }) {
  useServiceWorker();

  return (
    <>
      <OfflineBanner className="sticky top-0 z-40" />
      <div className="sr-only" role="status" aria-live="polite">
        Orovi Progressive Web App
      </div>
      {children}
      <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md">
        <InstallPrompt />
      </div>
    </>
  );
}
