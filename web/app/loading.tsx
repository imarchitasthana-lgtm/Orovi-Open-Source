import { PageLoading } from "@/components/ui/loading-states";

export default function Loading() {
  return (
    <main id="orovi-main" className="bg-background">
      <PageLoading label="Orovi is preparing your space…" />
    </main>
  );
}
