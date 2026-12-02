import type { MetadataRoute } from "next";

import { site } from "@/config/site";
import legal from "@/content/legal.json";
import { blogPosts } from "@/content/blog";

/**
 * Public sitemap for search engines.
 *
 * Indexable surfaces today: the landing page, the blog index, and
 * every published post. The authenticated app (dashboard, chat,
 * journal) is excluded — those pages require a login and would only
 * dilute crawl budget.
 */
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [
    {
      url: site.url,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${site.url}/blog`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${site.url}/about-orovi`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...["legal", ...legal.policies.map((policy) => policy.slug)].map((slug) => ({
      url: `${site.url}/${slug}`,
      lastModified: new Date("2026-09-30T00:00:00Z"),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...blogPosts.map((post) => ({
      url: `${site.url}/blog/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];

  return entries;
}
