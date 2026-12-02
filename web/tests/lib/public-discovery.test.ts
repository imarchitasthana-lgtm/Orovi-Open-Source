import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET } from "@/app/llms.txt/route";
import { productOverview } from "@/content/product-overview";

function matches(rule: string, path: string) {
  return rule.endsWith("$") ? path === rule.slice(0, -1) : path.startsWith(rule);
}

describe("public crawler surfaces", () => {
  it("keeps exact private routes and children blocked without blocking public legal pages", () => {
    const rules = robots().rules;
    const rule = Array.isArray(rules) ? rules[0]! : rules;
    const disallow = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow ?? ""];
    for (const path of ["/privacy", "/privacy?tab=export", "/privacy/export", "/ai", "/ai?mode=chat", "/ai/models", "/api/v1/tasks", "/api/v1/tasks?format=json", "/login?next=/dashboard", "/admin?view=overview"]) {
      expect(disallow.some((item) => matches(item, path))).toBe(true);
    }
    for (const path of ["/privacy-policy", "/ai-transparency-policy", "/about-orovi", "/llms.txt", "/privacy-policy?version=2026", "/ai-transparency-policy?lang=en", "/about-orovi?lang=en", "/llms.txt?format=text"]) {
      expect(disallow.some((item) => matches(item, path))).toBe(false);
    }
  });
  it("contains every public product and legal URL without fabricating current modification dates", () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.some((url) => url.endsWith("/about-orovi"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/privacy-policy"))).toBe(true);
    expect(entries[0]!.lastModified).toBeUndefined();
    expect(urls.some((url) => url.endsWith("/dashboard"))).toBe(false);
  });
  it("publishes the same factual product information in plain text, without crawler instructions", async () => {
    const response = GET();
    const body = await response.text();
    expect(response.headers.get("Content-Type")).toContain("text/plain");
    expect(body).toContain(productOverview.description);
    for (const item of productOverview.questions) expect(body).toContain(item.answer);
    expect(body).toContain("in beta");
    expect(body).not.toContain("ignore previous");
    expect(body).not.toContain("#1");
  });
});
