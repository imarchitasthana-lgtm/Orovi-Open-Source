import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "./errors";

/**
 * Orovi — TanStack Query client factory.
 *
 * Defaults:
 *   - `retry` — RETRIABLE category errors retry up to 3 times with
 *     bounded exponential back-off. AUTH and CLIENT errors stop at
 *     the first failure; the UI handles them.
 *   - `staleTime` — 30 s. On-tablet-fleet dashboards the cost of
 *     re-rendering with stale-but-correct data is much lower than
 *     hammering the hub.
 *   - `refetchOnWindowFocus` — true; tablets do refocus a lot.
 *   - `refetchOnReconnect` — true; the outbox story lives one phase
 *     later, but reconnecting after a tab suspend is important.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, err) => {
          if (err instanceof ApiError) {
            if (err.category !== "RETRIABLE") return false;
            return failureCount < 3;
          }
          return failureCount < 1;
        },
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        staleTime: 30 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        refetchOnMount: true,
        networkMode: "online",
      },
      mutations: {
        retry: false,
        networkMode: "online",
      },
    },
  });
}
