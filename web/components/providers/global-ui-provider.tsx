"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

/**
 * Global UI state shared across the application shell.
 *
 * Holds state that multiple chrome pieces need to coordinate:
 *   - mobile sidebar drawer
 *   - command palette open/closed
 *   - notification center open/closed
 *
 * This is intentionally NOT business state (auth, queries). It
 * is pure local UI state so it can live in React context without
 * affecting the global query cache.
 */
export interface GlobalUIContextValue {
  /** Whether the mobile sidebar drawer is open. */
  isMobileSidebarOpen: boolean;
  openMobileSidebar: () => void;
  closeMobileSidebar: () => void;
  toggleMobileSidebar: () => void;

  /** Whether the global command palette is open. */
  isCommandPaletteOpen: boolean;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  toggleCommandPalette: () => void;

  /** Whether the notification center is open. */
  isNotificationCenterOpen: boolean;
  openNotificationCenter: () => void;
  closeNotificationCenter: () => void;
  toggleNotificationCenter: () => void;
}

const GlobalUIContext = createContext<GlobalUIContextValue | null>(null);

export function GlobalUIProvider({ children }: { children: ReactNode }) {
  const [isMobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isCommandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isNotificationCenterOpen, setNotificationCenterOpen] = useState(false);

  const openMobileSidebar = useCallback(() => setMobileSidebarOpen(true), []);
  const closeMobileSidebar = useCallback(() => setMobileSidebarOpen(false), []);
  const toggleMobileSidebar = useCallback(
    () => setMobileSidebarOpen((prev) => !prev),
    [],
  );

  const openCommandPalette = useCallback(() => setCommandPaletteOpen(true), []);
  const closeCommandPalette = useCallback(() => setCommandPaletteOpen(false), []);
  const toggleCommandPalette = useCallback(() => setCommandPaletteOpen((prev) => !prev), []);

  const openNotificationCenter = useCallback(() => setNotificationCenterOpen(true), []);
  const closeNotificationCenter = useCallback(() => setNotificationCenterOpen(false), []);
  const toggleNotificationCenter = useCallback(
    () => setNotificationCenterOpen((prev) => !prev),
    [],
  );

  const value = useMemo<GlobalUIContextValue>(
    () => ({
      isMobileSidebarOpen,
      openMobileSidebar,
      closeMobileSidebar,
      toggleMobileSidebar,
      isCommandPaletteOpen,
      openCommandPalette,
      closeCommandPalette,
      toggleCommandPalette,
      isNotificationCenterOpen,
      openNotificationCenter,
      closeNotificationCenter,
      toggleNotificationCenter,
    }),
    [
      isMobileSidebarOpen,
      openMobileSidebar,
      closeMobileSidebar,
      toggleMobileSidebar,
      isCommandPaletteOpen,
      openCommandPalette,
      closeCommandPalette,
      toggleCommandPalette,
      isNotificationCenterOpen,
      openNotificationCenter,
      closeNotificationCenter,
      toggleNotificationCenter,
    ],
  );

  return <GlobalUIContext.Provider value={value}>{children}</GlobalUIContext.Provider>;
}

export function useGlobalUI(): GlobalUIContextValue {
  const ctx = useContext(GlobalUIContext);
  if (!ctx) {
    throw new Error("useGlobalUI must be used within a <GlobalUIProvider />");
  }
  return ctx;
}
