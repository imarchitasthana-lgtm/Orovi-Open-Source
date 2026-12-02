"use client";

import { useEffect, useState } from "react";

/**
 * Tracks `navigator.onLine` plus `online`/`offline` events.
 *
 * Phase 1.2 uses this for the global "you are offline" indicator;
 * the actual outbox-style write queue is deliberately out of scope.
 */
export function useOnline(): boolean {
  // Keep the first client render identical to SSR; read browser state after mount.
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setOnline(navigator.onLine);
    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  return online;
}
