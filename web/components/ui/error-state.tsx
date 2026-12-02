import { AlertTriangle, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";

import { ApiError, type ApiErrorCategory } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<ErrorState>` primitive.
 *
 * Renders a designed affordance for failed data fetches. Pass an
 * optional `ApiError` directly so consumers get a sensible default
 * (category, message, retry handler).
 */
export interface ErrorStateProps {
  title?: string;
  description?: string;
  error?: ApiError | Error | null;
  onRetry?: () => void;
  /** Optional override for the retry button label. Defaults to "Retry". */
  retryLabel?: string;
  action?: ReactNode;
  className?: string;
}

const CATEGORY_COPY: Record<ApiErrorCategory, { title: string; description: string }> = {
  AUTH: {
    title: "Please sign in again",
    description: "Your session has expired. Sign in to continue.",
  },
  CLIENT: {
    title: "Something went wrong",
    description: "We couldn't load this. Please try again.",
  },
  RETRIABLE: {
    title: "Service is busy",
    description: "We couldn't reach the service. Please try again in a moment.",
  },
};

export function ErrorState({
  title,
  description,
  error,
  onRetry,
  retryLabel = "Retry",
  action,
  className,
}: ErrorStateProps) {
  let resolvedTitle = title;
  let resolvedDescription = description;
  if (error instanceof ApiError) {
    resolvedTitle ??= CATEGORY_COPY[error.category].title;
    resolvedDescription ??= error.message || CATEGORY_COPY[error.category].description;
  } else if (error) {
    resolvedTitle ??= CATEGORY_COPY["CLIENT"].title;
    resolvedDescription ??= error.message || CATEGORY_COPY["CLIENT"].description;
  } else {
    resolvedTitle ??= CATEGORY_COPY["CLIENT"].title;
    resolvedDescription ??= CATEGORY_COPY["CLIENT"].description;
  }

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-lg border border-destructive/40 bg-card px-6 py-10 text-center",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive"
      >
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-foreground">{resolvedTitle}</h3>
        {resolvedDescription ? (
          <p className="max-w-md text-sm text-muted-foreground">{resolvedDescription}</p>
        ) : null}
      </div>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry} type="button" iconLabel={retryLabel}>
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
          <span>{retryLabel}</span>
        </Button>
      ) : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
