import Link from "next/link";

/** An honest state for features that do not yet have live account data. */
export function FeatureUnavailable({ title, description }: { title: string; description: string }) {
  return (
    <section className="w-full min-w-0 space-y-4 rounded-2xl border border-border bg-card p-6 sm:p-8">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{description}</p>
      <Link href="/dashboard" className="inline-flex text-sm font-medium text-primary underline">
        Back to Today
      </Link>
    </section>
  );
}
