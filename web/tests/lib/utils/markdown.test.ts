import { describe, expect, it } from "vitest";

import { applyMarkdownShortcut, renderMarkdown } from "@/lib/utils/markdown";

describe("renderMarkdown", () => {
  it("renders headings", () => {
    const html = renderMarkdown("# Hello\n## World");
    expect(html).toContain("<h1");
    expect(html).toContain("Hello");
    expect(html).toContain("<h2");
  });

  it("renders bold and italic", () => {
    const html = renderMarkdown("**bold** and *italic*");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>italic</em>");
  });

  it("renders a checklist", () => {
    const html = renderMarkdown("- [x] done\n- [ ] todo");
    expect(html).toContain("<input type=\"checkbox\"");
    expect(html).toContain("done");
    expect(html).toContain("todo");
  });

  it("escapes raw HTML", () => {
    const html = renderMarkdown("<script>alert(1)</script>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("renders links with target blank", () => {
    const html = renderMarkdown("[Orovi](https://example.com)");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('href="https://example.com"');
  });

  it("escapes special characters in link URLs exactly once", () => {
    const html = renderMarkdown("[Search](https://example.com?q=1&limit=10)");
    expect(html).toContain("https://example.com?q=1&amp;limit=10");
    expect(html).not.toContain("&amp;amp;");
  });

  it("sanitizes disallowed URL schemes", () => {
    const html = renderMarkdown("[click](javascript:alert(1))");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('href="#');
  });

  it("renders horizontal rules", () => {
    expect(renderMarkdown("---")).toContain("<hr");
    expect(renderMarkdown("***")).toContain("<hr");
  });
});

describe("applyMarkdownShortcut", () => {
  it("wraps selected text in bold", () => {
    const result = applyMarkdownShortcut("hello world", 6, 11, "bold");
    expect(result.text).toBe("hello **world**");
    expect(result.selectionStart).toBe(8);
    expect(result.selectionEnd).toBe(13);
  });

  it("adds a bullet list prefix to the current line", () => {
    const result = applyMarkdownShortcut("line one\nline two", 10, 18, "list");
    expect(result.text).toBe("line one\n- line two");
  });

  it("adds a checklist prefix", () => {
    const result = applyMarkdownShortcut("task", 0, 4, "checklist");
    expect(result.text).toBe("- [ ] task");
  });

  it("inserts a link placeholder when nothing is selected", () => {
    const result = applyMarkdownShortcut("", 0, 0, "link");
    expect(result.text).toBe("[text](url)");
  });
});
