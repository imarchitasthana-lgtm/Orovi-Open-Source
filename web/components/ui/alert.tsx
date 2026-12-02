import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { forwardRef, type HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

export const AlertTitle = forwardRef<HTMLHeadingElement, { children: React.ReactNode; className?: string }>(
  ({ children, className }, ref) => (
    <h5 ref={ref} className={cn("font-medium leading-none tracking-tight", className)}>
      {children}
    </h5>
  ),
);
AlertTitle.displayName = "AlertTitle";

export const AlertDescription = forwardRef<HTMLDivElement, { children: React.ReactNode; className?: string }>(
  ({ children, className }, ref) => (
    <div ref={ref} className={cn("text-sm leading-relaxed", className)}>
      {children}
    </div>
  ),
);
AlertDescription.displayName = "AlertDescription";


/**
 * Orovi `<Alert>` primitive.
 *
 * Use for inline system messages (not toast). The variant carries
 * semantic meaning and an automatically-selected icon.
 */
const alertVariants = cva(
  "relative w-full rounded-lg border px-4 py-3 text-sm",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground border-border",
        destructive:
          "border-destructive/50 text-destructive bg-destructive/10",
        success:
          "border-success/50 text-success bg-success/10",
        warning:
          "border-warning/50 text-warning bg-warning/10",
        info: "border-primary/50 text-primary bg-primary/10",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

const iconByVariant = {
  default: Info,
  destructive: AlertCircle,
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
} as const;

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  title?: string;
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = "default", title, children, ...props }, ref) => {
    const Icon = iconByVariant[variant ?? "default"];
    return (
      <div
        ref={ref}
        role="alert"
        className={cn(alertVariants({ variant }), "flex gap-3", className)}
        {...props}
      >
        <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="flex-1 space-y-1">
          {title ? (
            <h5 className="font-medium leading-none tracking-tight">{title}</h5>
          ) : null}
          {children ? <div className="leading-relaxed">{children}</div> : null}
        </div>
      </div>
    );
  },
);
Alert.displayName = "Alert";
