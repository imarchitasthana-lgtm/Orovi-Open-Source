"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState, type ReactNode } from "react";

import { createQueryClient } from "@/lib/api/query-client";

/**
 * Query provider.
 *
 * One QueryClient per browser tab — created lazily so that
 * server-side renders and client-side renders do not share a
 * client (which would otherwise leak cache across requests).
 *
 * Devtools only mount in development; the bundle stays clean in
 * the standalone production output we ship to tablets.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={client}>
      {children}
      {process.env.NODE_ENV === "development" ? (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      ) : null}
    </QueryClientProvider>
  );
}
