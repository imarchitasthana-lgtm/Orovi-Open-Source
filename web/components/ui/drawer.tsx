"use client";

import { type ComponentPropsWithoutRef, type ElementRef, forwardRef } from "react";

import { cn } from "@/lib/utils/cn";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./sheet";

/**
 * Orovi `<Drawer>` primitive.
 *
 * A convenience re-export of `<Sheet>` configured for the common
 * bottom-sheet pattern on tablets and phones. The API is identical
 * to Sheet except `side` is locked to "bottom" and the default
 * size is full-width.
 *
 * Why not a separate package? A drawer is just a sheet with a
 * different default side. Keeping one Radix Dialog-based primitive
 * reduces API surface while still giving feature code a readable
 * component name.
 */
export const Drawer = Sheet;
export const DrawerTrigger = SheetTrigger;
export const DrawerClose = SheetClose;

export const DrawerContent = forwardRef<
  ElementRef<typeof SheetContent>,
  Omit<ComponentPropsWithoutRef<typeof SheetContent>, "side">
>(({ className, ...props }, ref) => (
  <SheetContent
    ref={ref}
    side="bottom"
    className={cn("h-auto max-h-[80vh] rounded-t-lg", className)}
    {...props}
  />
));
DrawerContent.displayName = "DrawerContent";

export const DrawerHeader = SheetHeader;
export const DrawerFooter = SheetFooter;
export const DrawerTitle = SheetTitle;
export const DrawerDescription = SheetDescription;
