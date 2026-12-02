"use client";

import { Toaster as SonnerToaster, type ToasterProps } from "sonner";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Toaster>` primitive.
 *
 * A thin re-export of sonner's `<Toaster>` with the same styling
 * contract used in the provider. Use this if you ever need to mount
 * a second toast region (rare). The canonical instance lives in
 * `components/providers/toast-provider.tsx`.
 */
export function Toaster({ className, ...props }: ToasterProps) {
  return (
    <SonnerToaster
      className={cn(className)}
      toastOptions={{
        classNames: {
          toast:
            "bg-card text-card-foreground border border-border shadow-elevation2 rounded-lg px-4 py-3 text-sm",
        },
      }}
      {...props}
    />
  );
}
