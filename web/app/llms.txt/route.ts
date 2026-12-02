import { site } from "@/config/site";
import { productOverview } from "@/content/product-overview";

/** The same public facts as /about-orovi, with no private account content. */
export function GET() {
  const text = [
    "# Orovi",
    "",
    productOverview.description,
    "",
    "## How it works",
    ...productOverview.steps.map((step) => `- ${step.title}: ${step.detail}`),
    "",
    "## Questions",
    ...productOverview.questions.flatMap((item) => ["", `### ${item.question}`, item.answer]),
    "",
    "## Public sources",
    `- [Product overview](${site.url}/about-orovi)`,
    `- [Homepage](${site.url})`,
    `- [Privacy policy](${site.url}/privacy-policy)`,
    `- [AI transparency](${site.url}/ai-transparency-policy)`,
    `- [Sitemap](${site.url}/sitemap.xml)`,
    "",
  ].join("\n");
  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
