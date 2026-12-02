import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

describe("usePrefersReducedMotion", () => {
  it("returns true when the user prefers reduced motion", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({
        matches: query.includes("reduce"),
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);
  });
});
