"use client";

import { toast as sonnerToast } from "sonner";

/**
 * `toast()` — typed façade for sonner.
 *
 * Features import this; never import sonner directly. The `description`
 * and `duration` defaults are tuned for tablet use so a global
 * `toast("Saved")` lands at the consistent place in the UI.
 */
export const toast = Object.assign(
  (message: string, opts?: Parameters<typeof sonnerToast>[1]) =>
    sonnerToast(message, { duration: 3500, ...opts }),
  {
    success: sonnerToast.success,
    error: sonnerToast.error,
    warning: sonnerToast.warning,
    info: sonnerToast.info,
    promise: sonnerToast.promise,
    dismiss: sonnerToast.dismiss,
  },
);

export type Toast = typeof sonnerToast;
