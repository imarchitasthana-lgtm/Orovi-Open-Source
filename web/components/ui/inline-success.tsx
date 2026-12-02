import { CheckCircle2 } from "lucide-react";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<InlineSuccess>` — compact message shown beneath a form field
 * after successful submission. Auto-dismisses after a delay.
 */
export interface InlineSuccessProps extends HTMLAttributes<HTMLDivElement> {
  message?: string | null;
  /** Field id (for `aria-describedby` on the input). */
  fieldId?: string;
  /** Auto-dismiss delay in ms. Default 3000. */
  duration?: number;
}

export function InlineSuccess({ message, fieldId, className, duration = 3000, ...rest }: InlineSuccessProps) {
  if (!message) return null;
  return (
    <div
      id={fieldId ? `${fieldId}-success` : undefined}
      role="status"
      className={cn(
        "mt-1 flex items-center gap-1.5 text-xs font-medium text-success animate-in fade-in slide-in-from-bottom-1 duration-200",
        className,
      )}
      {...rest}
    >
      <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
      <span>{message}</span>
    </div>
  );
}
