import type { ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

interface PlaceholderCardProps {
  title: string;
  description?: string;
  feedbackId: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Placeholder card for settings that require a backend endpoint.
 *
 * Displays a consistent "coming soon" alert with the backend feedback
 * ID so the gap is transparent and traceable.
 */
export function PlaceholderCard({
  title,
  description,
  feedbackId,
  children,
  className,
}: PlaceholderCardProps) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert variant="default" role="status">
          <AlertTitle>Backend integration required</AlertTitle>
          <AlertDescription>
            This setting needs a backend endpoint before it can be edited.
            Tracked as <span className="font-mono text-xs">{feedbackId}</span>.
          </AlertDescription>
        </Alert>
        {children ? <div className="opacity-60 grayscale">{children}</div> : null}
      </CardContent>
    </Card>
  );
}
