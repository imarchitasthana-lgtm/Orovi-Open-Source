"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useTheme } from "next-themes";

import { useLocalStorage } from "@/hooks/use-local-storage";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

export type ThemeSetting = "dark" | "light" | "hc" | "system";
export type ReducedMotionSetting = "system" | "on" | "off";
export type DensitySetting = "compact" | "default" | "comfortable";
export type FontScaleSetting = "sm" | "base" | "lg";

export interface SettingsContextValue {
  theme: ThemeSetting;
  setTheme: (theme: ThemeSetting) => void;

  reducedMotion: ReducedMotionSetting;
  setReducedMotion: (value: ReducedMotionSetting) => void;
  effectiveReducedMotion: boolean;

  highContrast: boolean;
  setHighContrast: (value: boolean) => void;

  density: DensitySetting;
  setDensity: (value: DensitySetting) => void;

  fontScale: FontScaleSetting;
  setFontScale: (value: FontScaleSetting) => void;

  animations: "full" | "reduced";
  setAnimations: (value: "full" | "reduced") => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const DENSITY_KEY = "orovi.settings.density.v1";
const FONT_SCALE_KEY = "orovi.settings.font-scale.v1";
const REDUCED_MOTION_KEY = "orovi.settings.reduced-motion.v1";
const HIGH_CONTRAST_KEY = "orovi.settings.high-contrast.v1";
const ANIMATIONS_KEY = "orovi.settings.animations.v1";

/**
 * Settings provider.
 *
 * Owns local user preferences that affect the entire interface:
 * density, font scale, reduced motion, high contrast, and animation level.
 * Values are persisted to localStorage and mirrored to data-attributes on
 * `<html>` so CSS can react without JavaScript churn.
 *
 * Theme itself is delegated to next-themes; this provider exposes the same
 * typed `setTheme` for convenience.
 */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  const systemPrefersReducedMotion = usePrefersReducedMotion();

  const [reducedMotion, setReducedMotion] = useLocalStorage<ReducedMotionSetting>(REDUCED_MOTION_KEY, "system");
  const [highContrast, setHighContrast] = useLocalStorage<boolean>(HIGH_CONTRAST_KEY, false);
  const [density, setDensity] = useLocalStorage<DensitySetting>(DENSITY_KEY, "default");
  const [fontScale, setFontScale] = useLocalStorage<FontScaleSetting>(FONT_SCALE_KEY, "base");
  const [animations, setAnimations] = useLocalStorage<"full" | "reduced">(ANIMATIONS_KEY, "full");

  const effectiveReducedMotion =
    reducedMotion === "on" || (reducedMotion === "system" && Boolean(systemPrefersReducedMotion));

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-orovi-density", density);
    document.documentElement.setAttribute("data-orovi-font-scale", fontScale);
    document.documentElement.setAttribute("data-orovi-reduced-motion", reducedMotion);
    document.documentElement.setAttribute("data-orovi-high-contrast", String(highContrast));
    document.documentElement.setAttribute("data-orovi-animations", animations);
  }, [density, fontScale, reducedMotion, highContrast, animations]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      theme: (theme as ThemeSetting) ?? "system",
      setTheme,
      reducedMotion,
      setReducedMotion,
      effectiveReducedMotion,
      highContrast,
      setHighContrast,
      density,
      setDensity,
      fontScale,
      setFontScale,
      animations,
      setAnimations,
    }),
    [
      theme,
      setTheme,
      reducedMotion,
      setReducedMotion,
      effectiveReducedMotion,
      highContrast,
      setHighContrast,
      density,
      setDensity,
      fontScale,
      setFontScale,
      animations,
      setAnimations,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used within a <SettingsProvider />");
  }
  return ctx;
}
