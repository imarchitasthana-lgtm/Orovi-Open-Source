import type { Metadata } from "next";
import Link from "next/link";

import { site } from "@/config/site";
import { blogPosts } from "@/content/blog";

export const metadata: Metadata = {
  title: "Journal · Blog",
  description:
    "Notes from Orovi on privacy, calm productivity, and thoughtful use of cloud AI.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: `Journal · ${site.name}`,
    description:
      "Notes from Orovi on privacy, calm productivity, and thoughtful use of cloud AI.",
    url: `${site.url}/blog`,
    siteName: site.name,
    images: [{ url: site.ogImage, width: 1200, height: 630, alt: site.name }],
    locale: site.locale,
    type: "website",
  },
};

export default function BlogIndexPage() {
  return (
    <main className="min-h-dvh bg-[#0a0e14] px-5 py-12 text-[#f3f6fa] sm:px-8">
      <div className="mx-auto max-w-[760px]">
        <header className="mb-12 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-white/90" aria-label="Orovi home">
            <span className="text-sm font-semibold tracking-[0.02em]">{site.name}</span>
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-white/30 hover:text-white"
          >
            Sign in
          </Link>
        </header>

        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7fd9b8]">
          Journal
        </p>
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
          Notes from Orovi.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/45">
          Essays on why your private life deserves private software.
        </p>

        <div className="mt-10 space-y-4">
          {blogPosts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group block rounded-2xl border border-white/10 bg-white/[0.025] p-6 transition hover:border-[#5DCAA5]/30 hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-3 text-[11px] text-white/35">
                <time dateTime={post.date}>{post.date}</time>
                <span aria-hidden="true">·</span>
                <span>{post.readMinutes} min read</span>
              </div>
              <h2 className="mt-3 text-lg font-medium text-white/90 transition group-hover:text-white">
                {post.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/45">{post.excerpt}</p>
            </Link>
          ))}
        </div>

        <footer className="mt-16 border-t border-white/10 pt-8 text-sm text-white/35">
          <Link href="/" className="transition hover:text-white/70">
            ← Back to Orovi
          </Link>
        </footer>
      </div>
    </main>
  );
}
