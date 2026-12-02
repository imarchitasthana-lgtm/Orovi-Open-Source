import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Container>` — max-width wrapper.
 *
 * Caps content at 1440 px (desktop) and tabulates horizontal
 * padding up so the design breathes on a 1280 px tablet.
 */
export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8", className)} {...props} />;
}
