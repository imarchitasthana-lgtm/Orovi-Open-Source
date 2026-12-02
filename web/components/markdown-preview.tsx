"use client";

import { useEffect, useMemo, useRef } from "react";

import { renderMarkdown } from "@/lib/utils/markdown";

export interface MarkdownPreviewProps {
  markdown: string;
}

/**
 * `<MarkdownPreview>` — read-only preview of a markdown string.
 *
 * Uses the project's lightweight `renderMarkdown` helper so the preview
 * stays dependency-free and consistent across the journal editor, chat
 * messages, and any other surface that renders read-only markdown.
 *
 * Code blocks are hydrated on the client with a copy button so users can
 * grab snippets without selecting text by hand.
 */
export function MarkdownPreview({ markdown }: MarkdownPreviewProps) {
  const html = useMemo(() => renderMarkdown(markdown), [markdown]);
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void)[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    cleanupRef.current.forEach((fn) => fn());
    cleanupRef.current = [];

    const wrappers = container.querySelectorAll<HTMLDivElement>(".code-block-wrapper");

    for (const wrapper of wrappers) {
      if (wrapper.querySelector(".code-copy-btn")) continue;

      const button = document.createElement("button");
      button.type = "button";
      button.className =
        "code-copy-btn absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded bg-card/80 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground focus:opacity-100";
      button.setAttribute("aria-label", "Copy code");
      button.setAttribute("aria-live", "polite");
      button.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';

      const originalLabel = button.getAttribute("aria-label");

      const handleClick = async () => {
        const raw = wrapper.getAttribute("data-code") ?? "";
        // data-code is HTML-escaped; decode it back to plain text.
        const decoded = raw
          .replace(/&quot;/g, '"')
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&#039;/g, "'");
        try {
          await navigator.clipboard.writeText(decoded);
          button.setAttribute("aria-label", "Copied");
          button.innerHTML =
            '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>';
          setTimeout(() => {
            button.setAttribute("aria-label", originalLabel ?? "Copy code");
            button.innerHTML =
              '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
          }, 2000);
        } catch {
          // Clipboard unavailable; silently fail.
        }
      };

      button.addEventListener("click", handleClick);
      cleanupRef.current.push(() => button.removeEventListener("click", handleClick));

      wrapper.appendChild(button);
    }
  }, [html]);

  useEffect(() => {
    return () => {
      cleanupRef.current.forEach((fn) => fn());
      cleanupRef.current = [];
    };
  }, []);

  if (!markdown.trim()) {
    return (
      <p className="text-sm text-muted-foreground italic">
        Nothing to preview yet.
      </p>
    );
  }

  return (
    <div
      ref={containerRef}
      className="max-w-none leading-relaxed"
      aria-label="Markdown preview"
      role="region"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
