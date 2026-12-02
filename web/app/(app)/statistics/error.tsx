"use client";

import { PageHeader } from "@/components/ui/page-header";
import { ApiErrorState } from "@/components/ui/error-states";
import { Container, Section } from "@/components/layout";

/**
 * `/statistics` error boundary.
 *
 * Caught errors in the statistics subtree render a recoverable
 * error page with retry support. Wire the error to a monitoring
 * service here once one is available.
 */
export default function StatisticsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Container>
      <Section density="comfortable">
        <PageHeader title="Statistics" description="Something went wrong while loading your insights." />
        <ApiErrorState error={error} onRetry={reset} />
      </Section>
    </Container>
  );
}
