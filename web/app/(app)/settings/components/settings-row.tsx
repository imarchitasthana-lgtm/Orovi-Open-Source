import { HelpCircle } from "lucide-react";
import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { SaveStatusIndicator, type SaveStatus } from "./save-status-indicator";

interface SettingsRowProps {
  label: string;
  description?: string;
  control: ReactNode;
  className?: string;
  htmlFor?: string;
  tooltip?: string;
  saveStatus?: SaveStatus;
}

/**
 * Settings row.
 *
 * Lays out a setting label and description on the left with the
 * interactive control on the right. Automatically generates a
 * control id if none is supplied so the label is properly bound for
 * assistive technology. An optional tooltip adds context without
 * cluttering the description.
 */
export function SettingsRow({
  label,
  description,
  control,
  className,
  htmlFor,
  tooltip,
  saveStatus,
}: SettingsRowProps) {
  const generatedId = useId();
  const controlId = htmlFor ?? generatedId;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6",
        className,
      )}
    >
      <div className="space-y-1 sm:flex-1">
        <div className="flex items-center gap-2">
          <label
            htmlFor={controlId}
            className="text-sm font-medium leading-none text-foreground"
          >
            {label}
          </label>
          {tooltip ? (
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground"
                    aria-label={`More information about ${label}`}
                  >
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  {tooltip}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : null}
        </div>
        {description ? (
          <p className="text-sm text-muted-foreground" id={`${controlId}-description`}>
            {description}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-3 pt-0.5 sm:pt-1">
        {control}
        {saveStatus && saveStatus !== "idle" ? (
          <SaveStatusIndicator status={saveStatus} />
        ) : null}
      </div>
    </div>
  );
}
