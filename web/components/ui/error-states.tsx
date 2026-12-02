"use client";

import { WifiOff, AlertTriangle, ShieldAlert, Clock, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ApiError } from "@/lib/api/errors";

/**
 * Unified error-state components.
 *
 * Map `ApiError` categories and codes to concrete UI states so
 * every screen shows a useful, recoverable message instead of a
 * generic "Oops" fallback.
 */

export interface UnifiedErrorStateProps {
  /** Stable error code for support. */
  code?: string;
  /** Human-readable guidance. */
  message?: string;
  /** Optional retry action. */
  onRetry?: () => void;
  className?: string;
}

/** Network is unavailable. */
export function OfflineState({ onRetry, className }: { onRetry?: () => void; className?: string }) {
  return (
    <EmptyState
      icon={WifiOff}
      title="You're offline"
      description="Orovi can't reach the hub right now. Check your connection and try again."
      action={
        onRetry ? (
          <Button onClick={onRetry} variant="outline" iconLabel="Retry connection">
            <RefreshCw aria-hidden="true" className="mr-2 h-4 w-4" />
            Retry
          </Button>
        ) : null
      }
      className={className}
    />
  );
}

/** Request timed out. */
export function TimeoutState({ onRetry, className }: { onRetry?: () => void; className?: string }) {
  return (
    <EmptyState
      icon={Clock}
      title="Request timed out"
      description="Orovi took too long to respond. Check your connection and try again."
      action={
        onRetry ? (
          <Button onClick={onRetry} variant="outline" iconLabel="Retry request">
            <RefreshCw aria-hidden="true" className="mr-2 h-4 w-4" />
            Retry
          </Button>
        ) : null
      }
      className={className}
    />
  );
}

/** Permission / auth error. */
export function PermissionState({
  onRetry,
  className,
}: {
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <EmptyState
      icon={ShieldAlert}
      title="Access denied"
      description="Your session may have expired or this account lacks permission for that action."
      action={
        onRetry ? (
          <Button onClick={onRetry} variant="outline" iconLabel="Sign in again">
            Sign in again
          </Button>
        ) : null
      }
      className={className}
    />
  );
}

/** Rate limited. */
export function RateLimitState({
  onRetry,
  className,
}: {
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <EmptyState
      icon={AlertTriangle}
      title="Slow down"
      description="You've sent too many requests in a short time. Wait a moment, then try again."
      action={
        onRetry ? (
          <Button onClick={onRetry} variant="outline" iconLabel="Retry after rate limit">
            <RefreshCw aria-hidden="true" className="mr-2 h-4 w-4" />
            Retry
          </Button>
        ) : null
      }
      className={className}
    />
  );
}

/** Generic 500 / unexpected error. */
export function UnexpectedErrorState({
  code,
  message,
  onRetry,
  className,
}: UnifiedErrorStateProps) {
  return (
    <EmptyState
      icon={AlertTriangle}
      title="Something went wrong"
      description={message ?? "An unexpected error occurred. If this keeps happening, contact support."}
      data-error-code={code}
      action={
        onRetry ? (
          <Button onClick={onRetry} variant="outline" iconLabel="Try again">
            <RefreshCw aria-hidden="true" className="mr-2 h-4 w-4" />
            Try again
          </Button>
        ) : null
      }
      className={className}
    />
  );
}

/** Dispatch an `ApiError` to the correct state. */
export function ApiErrorState({
  error,
  onRetry,
  className,
}: {
  error: Error | null | undefined;
  onRetry?: () => void;
  className?: string;
}) {
  if (!error) return null;

  const isApiError = error instanceof ApiError;

  if (isApiError && error.category === "AUTH") {
    return <PermissionState onRetry={onRetry} className={className} />;
  }

  if (isApiError && error.code === "ai_timeout") {
    return <TimeoutState onRetry={onRetry} className={className} />;
  }

  if (isApiError && error.category === "RETRIABLE") {
    return <UnexpectedErrorState code={error.code} message={error.message} onRetry={onRetry} className={className} />;
  }

  if (isApiError) {
    return <UnexpectedErrorState code={error.code} message={error.message} onRetry={onRetry} className={className} />;
  }

  return <UnexpectedErrorState message={error.message} onRetry={onRetry} className={className} />;
}
