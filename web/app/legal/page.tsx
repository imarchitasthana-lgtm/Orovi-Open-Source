import type { Metadata } from "next";
import Link from "next/link";
import legal from "@/content/legal.json";

export const metadata: Metadata = {
  title: "Legal and Privacy",
  description: "Orovi terms, privacy, AI, device storage, retention, and deletion policies.",
  alternates: { canonical: "/legal" },
};

export default function LegalPage() {
  return (
    <main className="min-h-dvh bg-background px-6 py-12 text-foreground">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/" className="text-sm underline underline-offset-4">
          Back to Orovi
        </Link>
        <h1 className="text-3xl font-semibold">Legal and privacy</h1>
        <p className="text-sm leading-7 text-muted-foreground">
          {legal.operatorName} · {legal.operatorLocation} · Effective {legal.effectiveDate}
        </p>

        <ul className="divide-y divide-border">
          {legal.policies.map((policy) => (
            <li key={policy.slug} className="py-5">
              <Link href={`/${policy.slug}`} className="font-medium underline underline-offset-4">
                {policy.title}
              </Link>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{policy.summary}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm">
          Contact:{" "}
          <a href={`mailto:${legal.contactEmail}`} className="underline underline-offset-4">
            {legal.contactEmail}
          </a>
        </p>
      </div>
    </main>
  );
}
