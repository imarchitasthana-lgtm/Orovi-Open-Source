"use client";

import { useCallback } from "react";

import { applyMarkdownShortcut, type MarkdownAction } from "@/lib/utils/markdown";

interface UseMarkdownShortcutsOptions {
  onAction: (action: MarkdownAction) => void;
}

/**
 * Attach Markdown keyboard shortcuts to a textarea element.
 *
 * Supported shortcuts (Ctrl or Cmd):
 *   - B: bold
 *   - I: italic
 *   - H: heading
 *   - L: bullet list
 *   - Shift+L: checklist
 *   - Shift+.: blockquote
 *   - K: inline code
 *   - Shift+K: link
 */
export function useMarkdownShortcuts({ onAction }: UseMarkdownShortcutsOptions) {
  return useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (!(event.ctrlKey || event.metaKey)) return;

      const shift = event.shiftKey;
      let handled = true;

      switch (event.key) {
        case "b":
        case "B":
          onAction("bold");
          break;
        case "i":
        case "I":
          onAction("italic");
          break;
        case "h":
        case "H":
          onAction("heading");
          break;
        case "l":
        case "L":
          onAction(shift ? "checklist" : "list");
          break;
        case ".":
          if (shift) {
            onAction("blockquote");
          } else {
            handled = false;
          }
          break;
        case ">":
          onAction("blockquote");
          break;
        case "k":
        case "K":
          onAction(shift ? "link" : "code");
          break;
        default:
          handled = false;
      }

      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    [onAction],
  );
}
