import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

interface WrapperProps {
  children: ReactNode;
  /** Optional pre-configured client. Tests can seed cache before rendering. */
  client?: QueryClient;
}

/**
 * Test wrapper that provides the minimal provider stack for
 * components that depend on React Query. Router stubs should be
 * supplied per-test via `vi.mock("next/navigation")`.
 */
export function Wrapper({ children, client }: WrapperProps) {
  const [fallbackClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: false } },
      }),
  );

  return <QueryClientProvider client={client ?? fallbackClient}>{children}</QueryClientProvider>;
}
