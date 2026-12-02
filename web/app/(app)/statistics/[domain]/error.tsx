"use client";

import { PageHeader } from "@/components/ui/page-header";
import { ApiErrorState } from "@/components/ui/error-states";
import { Container, Section } from "@/components/layout";

/**
 * `/statistics/[domain]` error boundary.
 *
 * Caught errors in the drill-down subtree render a recoverable
 * error page with retry support. Wire the error to a monitoring
 * service here once one is available.
 */
export default function StatisticsDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Container>
      <Section density="comfortable">
        <PageHeader title="Statistics" description="Something went wrong while loading this metric." />
        <ApiErrorState error={error} onRetry={reset} />
      </Section>
    </Container>
  );
}
