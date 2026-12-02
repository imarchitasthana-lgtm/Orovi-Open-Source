import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useMediaQuery } from "@/hooks/use-media-query";

describe("useMediaQuery", () => {
  afterEach(() => {
    // Restore the default noop shim installed in tests/setup.ts.
  });

  it("returns matchMedia.matches once the effect runs", () => {
    const { result } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    // The default matchMedia shim in tests/setup.ts returns false.
    expect(result.current).toBe(false);
  });

  it("reflects matchMedia.matches after the effect runs", () => {
    // Override matchMedia for this test only.
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: true,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
    const { result } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(result.current).toBe(true);
  });
});
