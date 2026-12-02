"use client";

import {
  Bold,
  Italic,
  Heading,
  List,
  CheckSquare,
  Quote,
  Code,
  Link,
  Focus,
  Eye,
  EyeOff,
} from "lucide-react";
import type { ComponentType } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { MarkdownAction } from "@/lib/utils/markdown";

interface JournalToolbarProps {
  onAction: (action: MarkdownAction) => void;
  focusMode: boolean;
  onToggleFocus: () => void;
  previewMode: boolean;
  onTogglePreview: () => void;
  className?: string;
}

interface ToolbarItem {
  action: MarkdownAction;
  label: string;
  shortcut: string;
  icon: ComponentType<{ className?: string }>;
}

const items: ToolbarItem[] = [
  { action: "bold", label: "Bold", shortcut: "Ctrl+B / ⌘B", icon: Bold },
  { action: "italic", label: "Italic", shortcut: "Ctrl+I / ⌘I", icon: Italic },
  { action: "heading", label: "Heading", shortcut: "Ctrl+H / ⌘H", icon: Heading },
  { action: "list", label: "Bullet list", shortcut: "Ctrl+L / ⌘L", icon: List },
  { action: "checklist", label: "Checklist", shortcut: "Ctrl+Shift+L / ⌘⇧L", icon: CheckSquare },
  { action: "blockquote", label: "Quote", shortcut: "Ctrl+Shift+. / ⌘⇧.", icon: Quote },
  { action: "code", label: "Inline code", shortcut: "Ctrl+K / ⌘K", icon: Code },
  { action: "link", label: "Link", shortcut: "Ctrl+Shift+K / ⌘⇧K", icon: Link },
];

/**
 * `<JournalToolbar>` — formatting and view controls for the editor.
 *
 * Every formatting button is a single-icon button with an accessible
 * `aria-label` that includes its keyboard shortcut. The toolbar is
 * intentionally compact so it does not compete with the writing surface.
 */
export function JournalToolbar({
  onAction,
  focusMode,
  onToggleFocus,
  previewMode,
  onTogglePreview,
  className,
}: JournalToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 border-b border-border pb-3",
        className,
      )}
      aria-label="Journal formatting toolbar"
    >
      <div className="flex flex-wrap items-center gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Button
              key={item.action}
              variant="ghost"
              size="icon"
              onClick={() => onAction(item.action)}
              iconLabel={`${item.label} (${item.shortcut})`}
              title={`${item.label} (${item.shortcut})`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </Button>
          );
        })}
      </div>

      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={onTogglePreview}
          title={previewMode ? "Hide preview" : "Show preview"}
          aria-label={previewMode ? "Hide preview" : "Show preview"}
        >
          {previewMode ? <EyeOff className="mr-2 h-4 w-4" aria-hidden="true" /> : <Eye className="mr-2 h-4 w-4" aria-hidden="true" />}
          {previewMode ? "Editor" : "Preview"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleFocus}
          title={focusMode ? "Exit focus mode" : "Enter focus mode"}
          aria-label={focusMode ? "Exit focus mode" : "Enter focus mode"}
        >
          <Focus className="mr-2 h-4 w-4" aria-hidden="true" />
          {focusMode ? "Exit focus" : "Focus"}
        </Button>
      </div>
    </div>
  );
}
