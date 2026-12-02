import { PageLoading } from "@/components/ui/loading-states";
import { Container, Section } from "@/components/layout";

export default function StatisticsDetailLoading() {
  return (
    <Container>
      <Section density="comfortable">
        <PageLoading label="Loading details…" description="Preparing your analytics" />
      </Section>
    </Container>
  );
}
