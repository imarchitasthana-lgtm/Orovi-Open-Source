/**
 * Orovi — lightweight Markdown-to-HTML renderer.
 *
 * This is intentionally dependency-free. The backend stores plain
 * markdown; the frontend only needs a readable preview, so a small
 * regex-driven parser keeps the bundle tiny and avoids trusting a
 * third-party parser with user content.
 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const LINK_REGEX = /\[([^\]]+)\]\(([^)]+)\)/g;

function sanitizeUrl(href: string): string {
  const trimmed = href.trim();
  const allowed = /^(https?|mailto|tel):|^\//i;
  if (!allowed.test(trimmed) || /^javascript:/i.test(trimmed)) {
    return "#";
  }
  return escapeHtml(trimmed);
}

function inlineReplacements(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, `<code class="rounded bg-secondary px-1 py-0.5 text-sm font-mono text-foreground">$1</code>`);
}

/** Render inline text, including links and formatting, without double-escaping. */
function renderInline(text: string): string {
  LINK_REGEX.lastIndex = 0;

  const parts: string[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = LINK_REGEX.exec(text)) !== null) {
    const before = text.slice(lastIndex, match.index);
    parts.push(inlineReplacements(escapeHtml(before)));

    const rawLabel = match[1]!;
    const rawHref = match[2]!;
    const safeHref = sanitizeUrl(rawHref);

    parts.push(
      `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="text-primary underline underline-offset-2 hover:text-primary/80">` +
        `${inlineReplacements(escapeHtml(rawLabel))}</a>`,
    );

    lastIndex = match.index + match[0].length;
  }

  parts.push(inlineReplacements(escapeHtml(text.slice(lastIndex))));
  return parts.join("");
}

export type MarkdownAction =
  | "bold"
  | "italic"
  | "code"
  | "heading"
  | "list"
  | "checklist"
  | "blockquote"
  | "link";

interface MarkdownEditResult {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

function lineStartIndex(text: string, index: number): number {
  const start = text.lastIndexOf("\n", index - 1);
  return start === -1 ? 0 : start + 1;
}

function replaceLinePrefixes(text: string, start: number, end: number, prefix: string): string {
  const before = text.slice(0, start);
  const selected = text.slice(start, end);
  const after = text.slice(end);
  const lines = selected.split("\n");
  const replaced = lines
    .map((line) => {
      if (line.trimStart().startsWith(prefix)) return line;
      return prefix + line;
    })
    .join("\n");
  return before + replaced + after;
}

/** Apply a markdown formatting shortcut to the current selection. */
export function applyMarkdownShortcut(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  action: MarkdownAction,
): MarkdownEditResult {
  const before = text.slice(0, selectionStart);
  const selected = text.slice(selectionStart, selectionEnd);
  const after = text.slice(selectionEnd);

  switch (action) {
    case "bold": {
      const wrapped = `**${selected}**`;
      const newText = before + wrapped + after;
      return {
        text: newText,
        selectionStart: selectionStart + 2,
        selectionEnd: selectionEnd + 2,
      };
    }
    case "italic": {
      const wrapped = `*${selected}*`;
      const newText = before + wrapped + after;
      return {
        text: newText,
        selectionStart: selectionStart + 1,
        selectionEnd: selectionEnd + 1,
      };
    }
    case "code": {
      const wrapped = `\`${selected}\``;
      const newText = before + wrapped + after;
      return {
        text: newText,
        selectionStart: selectionStart + 1,
        selectionEnd: selectionEnd + 1,
      };
    }
    case "link": {
      if (selected) {
        const wrapped = `[${selected}](url)`;
        const newText = before + wrapped + after;
        return {
          text: newText,
          selectionStart: selectionStart + selected.length + 3,
          selectionEnd: selectionStart + selected.length + 6,
        };
      }
      const inserted = "[text](url)";
      const newText = before + inserted + after;
      return {
        text: newText,
        selectionStart: selectionStart + 1,
        selectionEnd: selectionStart + 5,
      };
    }
    case "heading":
    case "list":
    case "checklist":
    case "blockquote": {
      const startLine = lineStartIndex(text, selectionStart);
      const prefix =
        action === "heading" ? "# " : action === "list" ? "- " : action === "checklist" ? "- [ ] " : "> ";
      const newText = replaceLinePrefixes(text, startLine, selectionEnd, prefix);
      const offset = prefix.length;
      return {
        text: newText,
        selectionStart: selectionStart + offset,
        selectionEnd: selectionEnd + offset,
      };
    }
  }
}

/** Convert a raw markdown string to safe, read-only HTML. */
export function renderMarkdown(markdown: string): string {
  if (!markdown.trim()) return "";

  const lines = markdown.split("\n");
  let html = "";
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let inList = false;
  let listType: "ul" | "ol" | null = null;

  const closeList = () => {
    if (inList && listType) {
      html += `</${listType}>`;
      inList = false;
      listType = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;

    if (line.trim().startsWith("```")) {
      if (!inCodeBlock) {
        closeList();
        inCodeBlock = true;
        codeBuffer = [];
      } else {
        inCodeBlock = false;
        const code = codeBuffer.join("\n");
        const escaped = escapeHtml(code);
        const safeCode = escaped.replace(/"/g, "&quot;");
        html += `<div class="code-block-wrapper group relative my-4 rounded-lg bg-secondary p-4 overflow-x-auto" data-code="${safeCode}">`;
        html += `<pre class="m-0"><code>${escaped}</code></pre>`;
        html += `</div>`;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Horizontal rule
    if (/^(#{3,}|\*{3,}|-{3,})\s*$/.test(line)) {
      closeList();
      html += `<hr class="my-6 border-border" />`;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1]!.length;
      const sizeClass =
        level === 1
          ? "text-3xl"
          : level === 2
            ? "text-2xl"
            : level === 3
              ? "text-xl"
              : "text-lg";
      const content = renderInline(headingMatch[2]!.trim());
      html += `<h${level} class="${sizeClass} font-semibold tracking-tight text-foreground mt-6 mb-2">${content}</h${level}>`;
      continue;
    }

    // Unordered/checklist item (require a delimiter after the bullet so "**bold**" is not treated as a list)
    const ulMatch = /^\s*[-\*](?!\S)\s*(\[[ x]\])?\s*(.+)$/.exec(line);
    if (ulMatch) {
      if (!inList || listType !== "ul") {
        closeList();
        html += `<ul class="list-disc pl-6 space-y-1 my-2 text-foreground">`;
        inList = true;
        listType = "ul";
      }
      const checked = ulMatch[1]?.toLowerCase() === "[x]";
      const content = renderInline(ulMatch[2]!.trim());
      if (ulMatch[1]) {
        html += `<li class="flex items-start gap-2"><input type="checkbox" disabled ${checked ? "checked" : ""} class="mt-1" aria-label="checkbox" /> <span>${content}</span></li>`;
      } else {
        html += `<li>${content}</li>`;
      }
      continue;
    }

    // Ordered list item
    const olMatch = /^\s*(\d+)\.\s+(.+)$/.exec(line);
    if (olMatch) {
      if (!inList || listType !== "ol") {
        closeList();
        html += `<ol class="list-decimal pl-6 space-y-1 my-2 text-foreground">`;
        inList = true;
        listType = "ol";
      }
      const content = renderInline(olMatch[2]!.trim());
      html += `<li>${content}</li>`;
      continue;
    }

    closeList();

    // Empty line
    if (line.trim() === "") {
      html += `<br />`;
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      const content = renderInline(line.slice(2).trim());
      html += `<blockquote class="border-l-4 border-primary pl-4 italic text-muted-foreground my-4">${content}</blockquote>`;
      continue;
    }

    // Paragraph with inline formatting and links
    html += `<p class="leading-relaxed text-foreground mb-4">${renderInline(line.trim())}</p>`;
  }

  closeList();

  return html;
}
