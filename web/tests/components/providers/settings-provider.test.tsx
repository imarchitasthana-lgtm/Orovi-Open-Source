import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, beforeEach, afterEach } from "vitest";

import { SettingsProvider, useSettings } from "@/components/providers/settings-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";

const SETTINGS_KEYS = [
  "orovi.settings.density.v1",
  "orovi.settings.font-scale.v1",
  "orovi.settings.reduced-motion.v1",
  "orovi.settings.high-contrast.v1",
  "orovi.settings.animations.v1",
];

function clearSettingsStorage(): void {
  for (const key of SETTINGS_KEYS) {
    window.localStorage.removeItem(key);
  }
}

describe("SettingsProvider", () => {
  beforeEach(() => {
    clearSettingsStorage();
  });

  afterEach(() => {
    clearSettingsStorage();
    document.documentElement.removeAttribute("data-orovi-density");
    document.documentElement.removeAttribute("data-orovi-font-scale");
    document.documentElement.removeAttribute("data-orovi-reduced-motion");
    document.documentElement.removeAttribute("data-orovi-high-contrast");
    document.documentElement.removeAttribute("data-orovi-animations");
  });
  it("provides default values", () => {
    const { result } = renderHook(() => useSettings(), {
      wrapper: ({ children }) => (
        <ThemeProvider>
          <SettingsProvider>{children}</SettingsProvider>
        </ThemeProvider>
      ),
    });

    expect(result.current.density).toBe("default");
    expect(result.current.fontScale).toBe("base");
    expect(result.current.reducedMotion).toBe("system");
    expect(result.current.highContrast).toBe(false);
    expect(result.current.animations).toBe("full");
  });

  it("persists density changes to localStorage", async () => {
    const { result } = renderHook(() => useSettings(), {
      wrapper: ({ children }) => (
        <ThemeProvider>
          <SettingsProvider>{children}</SettingsProvider>
        </ThemeProvider>
      ),
    });

    act(() => {
      result.current.setDensity("compact");
    });

    expect(result.current.density).toBe("compact");
    await waitFor(() => {
      expect(window.localStorage.getItem("orovi.settings.density.v1")).toBe(
        JSON.stringify("compact"),
      );
    });
  });

  it("applies data-attributes to the document element", async () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <div data-testid="child">child</div>
        </SettingsProvider>
      </ThemeProvider>,
    );

    expect(screen.getByTestId("child")).toBeInTheDocument();
    await waitFor(() => {
      expect(document.documentElement.getAttribute("data-orovi-density")).toBe("default");
      expect(document.documentElement.getAttribute("data-orovi-font-scale")).toBe("base");
    });
  });

  it("computes effective reduced motion from the system preference when set to system", () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList;

    try {
      const { result } = renderHook(() => useSettings(), {
        wrapper: ({ children }) => (
          <ThemeProvider>
            <SettingsProvider>{children}</SettingsProvider>
          </ThemeProvider>
        ),
      });

      expect(result.current.effectiveReducedMotion).toBe(true);
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it("overrides system reduced motion when set to off", () => {
    const { result } = renderHook(() => useSettings(), {
      wrapper: ({ children }) => (
        <ThemeProvider>
          <SettingsProvider>{children}</SettingsProvider>
        </ThemeProvider>
      ),
    });

    act(() => {
      result.current.setReducedMotion("off");
    });

    expect(result.current.effectiveReducedMotion).toBe(false);
  });
});
