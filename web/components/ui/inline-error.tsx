import { AlertCircle } from "lucide-react";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<InlineError>` — compact message shown beneath a form field.
 *
 * Uses `role="alert"` so form errors announce synchronously when
 * validation fails on submit.
 */
export interface InlineErrorProps extends HTMLAttributes<HTMLDivElement> {
  message?: string | null;
  /** Field id (for `aria-describedby` on the input). */
  fieldId?: string;
}

export function InlineError({ message, fieldId, className, ...rest }: InlineErrorProps) {
  if (!message) return null;
  return (
    <div
      id={fieldId ? `${fieldId}-error` : undefined}
      role="alert"
      className={cn(
        "mt-1 flex items-center gap-1.5 text-xs font-medium text-destructive",
        className,
      )}
      {...rest}
    >
      <AlertCircle aria-hidden="true" className="h-3.5 w-3.5" />
      <span>{message}</span>
    </div>
  );
}
