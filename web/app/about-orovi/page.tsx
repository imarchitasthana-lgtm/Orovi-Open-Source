import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { site } from "@/config/site";
import { productOverview } from "@/content/product-overview";
import { BrandMark } from "@/components/ui/brand-mark";

export const metadata: Metadata = {
  title: "About Orovi — goals, daily actions, and progress",
  description: productOverview.description,
  alternates: {
    canonical: `${site.url}/about-orovi`,
    types: { "text/plain": `${site.url}/llms.txt` },
  },
};

export default function AboutOroviPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Orovi",
    url: site.url,
    description: productOverview.description,
    applicationCategory: "ProductivityApplication",
    operatingSystem: "Web",
    featureList: productOverview.steps.map((step) => step.title),
  };
  return (
    <main id="orovi-main" className="min-h-dvh bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-4 border-b border-border px-5 py-6">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
          <BrandMark size={28} />
          Orovi
        </Link>
        <Link
          href="/signup"
          className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Explore the beta
        </Link>
      </header>
      <article className="mx-auto max-w-4xl space-y-12 px-5 py-14 sm:px-8 sm:py-20">
        <div>
          <p className="text-xs uppercase tracking-[.2em] text-primary">Your Personal Growth OS</p>
          <h1 className="mt-5 max-w-2xl text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
            A little more direction.
            <br />A clearer next step.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-muted-foreground">
            {productOverview.description}
          </p>
        </div>
        <section aria-labelledby="how-orovi-works">
          <h2 id="how-orovi-works" className="text-2xl font-medium">
            How Orovi fits into your day
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2">
            {productOverview.steps.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-border bg-card p-6">
                <span className="text-xs text-primary">0{index + 1}</span>
                <h3 className="mt-3 font-medium">{step.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{step.detail}</p>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="orovi-questions">
          <h2 id="orovi-questions" className="text-2xl font-medium">
            Questions about Orovi
          </h2>
          <dl className="mt-6 divide-y divide-border">
            {productOverview.questions.map((item) => (
              <div key={item.question} className="py-6">
                <dt className="font-medium">{item.question}</dt>
                <dd className="mt-3 text-sm leading-7 text-muted-foreground">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="orovi-founder">
          <h2 id="orovi-founder" className="text-2xl font-medium">
            Follow the founder
          </h2>
          <a
            href={site.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex text-sm text-primary underline underline-offset-4"
            aria-label="Archit.10x on Instagram (opens in a new tab)"
          >
            Archit.10x on Instagram
          </a>
        </section>
        <div className="flex flex-wrap gap-5 text-sm">
          <Link href="/signup" className="inline-flex items-center gap-2 text-primary">
            Start with one goal <ArrowRight size={16} />
          </Link>
          <Link href="/privacy-policy" className="underline underline-offset-4">
            Privacy policy
          </Link>
          <Link href="/ai-transparency-policy" className="underline underline-offset-4">
            AI transparency
          </Link>
          <a href="/llms.txt" className="underline underline-offset-4">
            Plain-text product overview
          </a>
        </div>
      </article>
    </main>
  );
}
