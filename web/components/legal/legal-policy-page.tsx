import Link from "next/link";
import { BrandMark } from "@/components/ui/brand-mark";
import legal from "@/content/legal.json";

type Policy = (typeof legal.policies)[number];

export function LegalPolicyPage({ policy }: { policy: Policy }) {
  return (
    <main className="min-h-dvh bg-background px-6 py-12 text-foreground sm:px-8">
      <article className="mx-auto max-w-3xl space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm underline underline-offset-4"
        >
          <BrandMark size={24} /> Back to Orovi
        </Link>
        <header className="space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{policy.title}</h1>
          <p className="leading-7 text-muted-foreground">{policy.summary}</p>
          <p className="text-sm text-muted-foreground">
            Effective {legal.effectiveDate} · Updated {legal.updatedAt} · Version {legal.version}
          </p>

          <p className="text-sm leading-6">
            {legal.operatorName} · {legal.operatorLocation}
            <br />
            Legal and privacy contact:{" "}
            <a className="underline underline-offset-4" href={`mailto:${legal.contactEmail}`}>
              {legal.contactEmail}
            </a>
          </p>
        </header>
        {policy.sections.map((section) => (
          <section key={section.title} className="space-y-4">
            <h2 className="text-xl font-semibold">{section.title}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="text-sm leading-7 text-muted-foreground">
                {paragraph}
              </p>
            ))}
            {section.items.length ? (
              <ul className="list-disc space-y-3 pl-6 text-sm leading-7 text-muted-foreground">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <nav
          aria-label="Related legal policies"
          className="flex flex-wrap gap-x-5 gap-y-3 border-t border-border pt-6 text-sm"
        >
          <Link href="/legal" className="underline underline-offset-4">
            All legal policies
          </Link>
          {legal.policies
            .filter((item) => item.slug !== policy.slug)
            .map((item) => (
              <Link key={item.slug} href={`/${item.slug}`} className="underline underline-offset-4">
                {item.title}
              </Link>
            ))}
        </nav>
      </article>
    </main>
  );
}
