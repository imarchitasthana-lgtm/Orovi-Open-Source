"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { createContext, useContext, forwardRef, type ComponentPropsWithoutRef, type ElementRef } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Tabs>` family (Radix).
 *
 * Two visual variants: `bar` (left-aligned underline) and `pill`
 * (rounded full background). The variant is propagated from
 * `<TabsList>` to `<TabsTrigger>` via a small context so the trigger
 * does not need to inherit the prop through `<TabsTrigger variant=>`.
 */
export const Tabs = TabsPrimitive.Root;

type TabsVariant = "bar" | "pill";
const TabsVariantContext = createContext<TabsVariant>("bar");

export const TabsList = forwardRef<
  ElementRef<typeof TabsPrimitive.List>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.List> & { variant?: TabsVariant }
>(({ className, variant = "bar", ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "inline-flex items-center gap-1 text-muted-foreground",
      variant === "bar" && "h-11 justify-start rounded-none border-b border-border bg-transparent p-0",
      variant === "pill" && "h-11 rounded-md bg-muted p-1",
      className,
    )}
    {...props}
  >
    <TabsVariantContext.Provider value={variant}>{props.children}</TabsVariantContext.Provider>
  </TabsPrimitive.List>
));
TabsList.displayName = "TabsList";

export const TabsTrigger = forwardRef<
  ElementRef<typeof TabsPrimitive.Trigger>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => {
  const variant = useContext(TabsVariantContext);
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-sm text-sm font-medium",
        "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        "data-[state=active]:text-foreground",
        variant === "bar" &&
          "h-11 px-4 -mb-px data-[state=active]:border-b-2 data-[state=active]:border-primary",
        variant === "pill" &&
          "h-9 px-3 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-elevation1",
        className,
      )}
      {...props}
    />
  );
});
TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = forwardRef<
  ElementRef<typeof TabsPrimitive.Content>,
  ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      "[&_[data-state=inactive]]:hidden",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = "TabsContent";
