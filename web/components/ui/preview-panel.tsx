import { getPreviewDetails } from "@/lib/api/search-preview";
import type { QuickAction, SearchHit } from "@/lib/api/search";
import { searchIconMap } from "@/components/ui/search-result";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils/cn";
import { ArrowRight, Zap } from "lucide-react";

export type PreviewItem = SearchHit | QuickAction;

export interface PreviewPanelProps {
  item?: PreviewItem | null;
  className?: string;
  onNavigate?: (href: string) => void;
}

/**
 * `<PreviewPanel>` — side panel that surfaces metadata for the currently
 * active command-palette item.
 *
 * The preview is purely presentational; all data is backend-provided.
 * When no item is selected, it renders a calm empty state.
 */
export function PreviewPanel({ item, className, onNavigate }: PreviewPanelProps) {
  if (!item) {
    return (
      <div
        className={cn(
          "hidden w-72 shrink-0 border-l border-border bg-muted/20 px-4 py-6 lg:flex",
          className,
        )}
      >
        <EmptyState
          icon={Zap}
          title="Explore"
          description="Use the arrow keys to preview a result, then press Enter to open it."
          className="h-full w-full border-none bg-transparent"
        />
      </div>
    );
  }

  if (isQuickAction(item)) {
    return (
      <QuickActionPreview
        item={item}
        className={className}
        onNavigate={onNavigate}
      />
    );
  }

  const preview = getPreviewDetails(item);

  return (
    <div
      className={cn(
        "hidden w-72 shrink-0 flex-col border-l border-border bg-muted/20 px-4 py-6 lg:flex",
        className,
      )}
      aria-label={`Preview ${item.title}`}
      role="region"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="flex-1">
        <div className="mb-4 flex items-start gap-3">
          <PreviewIcon name={item.icon} />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
            <Badge variant="secondary" className="mt-1.5 text-[10px] leading-none">
              {item.category}
            </Badge>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">{preview.description}</p>

        {preview.fields.length > 0 ? (
          <dl className="mt-6 space-y-3">
            {preview.fields.map((field) => (
              <div key={field.label}>
                <dt className="text-xs font-medium text-muted-foreground">{field.label}</dt>
                <dd className="text-sm text-foreground">{field.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>

      <Button
        variant="default"
        size="sm"
        className="mt-4 w-full"
        onClick={() => onNavigate?.(item.href)}
      >
        Open
        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

function isQuickAction(item: PreviewItem): item is QuickAction {
  return "label" in item;
}

function QuickActionPreview({
  item,
  className,
  onNavigate,
}: {
  item: QuickAction;
  className?: string;
  onNavigate?: (href: string) => void;
}) {
  return (
    <div
      className={cn(
        "hidden w-72 shrink-0 flex-col border-l border-border bg-muted/20 px-4 py-6 lg:flex",
        className,
      )}
      aria-label={`Preview ${item.label}`}
      role="region"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="flex-1">
        <div className="mb-4 flex items-start gap-3">
          <PreviewIcon name={item.icon} />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-foreground">{item.label}</h3>
            <Badge variant="secondary" className="mt-1.5 text-[10px] leading-none">
              Quick action
            </Badge>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Run this command to navigate to {item.label.toLowerCase()}.
        </p>
      </div>

      <Button variant="default" size="sm" className="mt-4 w-full" onClick={() => onNavigate?.(item.href)}>
        Open
        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

function PreviewIcon({ name }: { name?: string }) {
  if (!name) return null;
  const Icon = searchIconMap[name];
  if (!Icon) return null;
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
      <Icon className="h-5 w-5" aria-hidden="true" />
    </div>
  );
}
