import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Spacer>` — flexible inline spacer for justify-between lists.
 *
 * Resolves to `flex: 1` so siblings push to opposite ends:
 *
 *   <Inline>
 *     <Logo />
 *     <Spacer />
 *     <User />
 *   </Inline>
 */
export function Spacer({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={cn("flex-1", className)} {...props} />;
}
