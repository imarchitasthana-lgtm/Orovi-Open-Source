"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

import { ErrorState } from "@/components/ui/error-state";
import { cn } from "@/lib/utils/cn";

/**
 * `<ErrorBoundary>` — class-based root boundary.
 *
 * Catches uncaught React rendering errors. Renders the supplied
 * `fallback` or the default `<ErrorState>` with a reload action.
 *
 * Error boundaries MUST be class-based — React 19 still expects
 * a componentDidCatch or getDerivedStateFromError hook.
 */
export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
  className?: string;
}

export interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.error("<ErrorBoundary>", error, info.componentStack);
    }
    this.props.onError?.(error, info);
  }

  private readonly handleReset = (): void => {
    this.setState({ error: null });
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(error, this.handleReset);

    return (
      <div className={cn("flex min-h-[40vh] items-center justify-center p-6", this.props.className)}>
        <ErrorState error={error} onRetry={this.handleReset} />
      </div>
    );
  }
}
