"use client";

import { Toaster as SonnerToaster } from "sonner";
import type { ReactNode } from "react";

/**
 * Toast provider.
 *
 * Sonner under the hood. The theme is wired to our `data-theme`
 * attribute so a user toggling dark / light also re-themes toasts
 * without a re-render. Rich colors show semantic variants
 * (success / warning / destructive) as the sonner docs intend.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <SonnerToaster
        position="top-right"
        theme="system"
        richColors
        closeButton
        duration={4000}
        visibleToasts={5}
        offset={16}
        gap={8}
        toastOptions={{
          classNames: {
            toast:
              "bg-card text-card-foreground border border-border shadow-elevation2 " +
              "rounded-lg px-4 py-3 text-sm",
            title: "font-medium",
            description: "text-muted-foreground",
            actionButton: "bg-primary text-primary-foreground",
            cancelButton: "bg-muted text-muted-foreground",
          },
        }}
      />
    </>
  );
}
