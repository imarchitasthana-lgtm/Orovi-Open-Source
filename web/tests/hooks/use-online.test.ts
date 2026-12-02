import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useOnline } from "@/hooks/use-online";

describe("useOnline", () => {
  it("reflects navigator.onLine on first render", () => {
    Object.defineProperty(window.navigator, "onLine", { configurable: true, get: () => true });
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(true);
  });

  it("flips to false when an offline event fires", () => {
    Object.defineProperty(window.navigator, "onLine", { configurable: true, get: () => true });
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(true);
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(result.current).toBe(false);
  });

  it("flips to true when an online event fires", () => {
    Object.defineProperty(window.navigator, "onLine", { configurable: true, get: () => false });
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(false);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(result.current).toBe(true);
  });
});
