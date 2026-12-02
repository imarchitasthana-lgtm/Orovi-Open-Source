"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps, ReactNode } from "react";

import { defaultTheme } from "@/config/env";

/**
 * Theme provider.
 *
 * Wraps next-themes and binds its mode to our `data-theme` attribute
 * (matches Tailwind's `darkMode` selector in
 * `tailwind.config.ts`). The default theme is `dark` per the
 * Phase 1.2 brief; light and high-contrast are exposed for Phase X.
 *
 * System preference is honored only when `defaultTheme === "system"`
 * — otherwise the app commits to its declared default to avoid a
 * flash of incorrect theme on first paint.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme={defaultTheme}
      enableSystem={defaultTheme === "system"}
      themes={["dark", "light", "hc"]}
      disableTransitionOnChange={false}
      storageKey="orovi.theme.v1"
    >
      {children}
    </NextThemesProvider>
  );
}

export type ThemeProviderProps = ComponentProps<typeof NextThemesProvider>;
