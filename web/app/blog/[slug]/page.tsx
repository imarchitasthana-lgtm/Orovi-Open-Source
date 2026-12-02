import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { site } from "@/config/site";
import { blogPosts, getPostBySlug } from "@/content/blog";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    return { title: "Not found" };
  }
  return {
    title: `${post.title} · Journal`,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: `${post.title} · ${site.name}`,
      description: post.excerpt,
      url: `${site.url}/blog/${post.slug}`,
      siteName: site.name,
      images: [{ url: site.ogImage, width: 1200, height: 630, alt: site.name }],
      locale: site.locale,
      type: "article",
      publishedTime: post.date,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    notFound();
  }

  return (
    <main className="min-h-dvh bg-[#0a0e14] px-5 py-12 text-[#f3f6fa] sm:px-8">
      <div className="mx-auto max-w-[720px]">
        <header className="mb-12 flex items-center justify-between">
          <Link href="/blog" className="text-sm font-semibold tracking-[0.02em] text-white/85 transition hover:text-white" aria-label="Back to journal">
            {site.name} · Journal
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-white/30 hover:text-white"
          >
            Sign in
          </Link>
        </header>

        <article>
          <div className="flex items-center gap-3 text-xs text-white/35">
            <time dateTime={post.date}>{post.date}</time>
            <span aria-hidden="true">·</span>
            <span>{post.readMinutes} min read</span>
          </div>
          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] text-white sm:text-[2.6rem] sm:leading-[1.15]">
            {post.title}
          </h1>
          <p className="mt-5 text-lg leading-8 text-white/50">{post.excerpt}</p>

          <div className="mt-10 space-y-9">
            {post.sections.map((section, index) => (
              <section key={index} className="space-y-4">
                {section.heading ? (
                  <h2 className="text-xl font-medium text-white/90">{section.heading}</h2>
                ) : null}
                {section.paragraphs.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex} className="text-[15px] leading-8 text-white/60">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </article>

        <nav aria-label="Keep reading" className="mt-14 space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7fd9b8]">
            Keep reading
          </p>
          {blogPosts
            .filter((other) => other.slug !== post.slug)
            .map((other) => (
              <Link
                key={other.slug}
                href={`/blog/${other.slug}`}
                className="block rounded-2xl border border-white/10 bg-white/[0.025] p-5 transition hover:border-[#5DCAA5]/30 hover:bg-white/[0.04]"
              >
                <span className="block text-[15px] font-medium text-white/90">
                  {other.title}
                </span>
                <span className="mt-1 block text-sm leading-6 text-white/45">
                  {other.excerpt}
                </span>
              </Link>
            ))}
        </nav>

        <footer className="mt-16 border-t border-white/10 pt-8">
          <p className="text-sm leading-6 text-white/45">
            Orovi is a private workspace for journaling, habits, reading, and clearer decisions —
            with cloud AI and context controls.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex items-center rounded-xl bg-[#5DCAA5] px-5 py-2.5 text-sm font-semibold text-[#0a1410] transition hover:brightness-110"
          >
            Start your private workspace
          </Link>
        </footer>
      </div>
    </main>
  );
}
