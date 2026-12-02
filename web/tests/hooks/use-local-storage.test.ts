import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useLocalStorage } from "@/hooks/use-local-storage";

describe("useLocalStorage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  it("hydrates from an existing key on first render", () => {
    window.localStorage.setItem("orovi.test", JSON.stringify("persisted"));
    const { result } = renderHook(() => useLocalStorage<string>("orovi.test", "default"));
    expect(result.current[0]).toBe("persisted");
  });

  it("uses the initial value when the key is absent", () => {
    const { result } = renderHook(() => useLocalStorage<number>("orovi.test", 42));
    expect(result.current[0]).toBe(42);
  });

  it("writes to localStorage on every state change", () => {
    const { result } = renderHook(() => useLocalStorage<string>("orovi.test", "initial"));
    act(() => {
      result.current[1]("next");
    });
    expect(window.localStorage.getItem("orovi.test")).toBe(JSON.stringify("next"));
  });

  it("respects the functional updater and persists the resolved value", () => {
    const { result } = renderHook(() => useLocalStorage<number>("orovi.test", 0));
    act(() => {
      result.current[1]((prev) => prev + 5);
    });
    expect(result.current[0]).toBe(5);
    expect(window.localStorage.getItem("orovi.test")).toBe(JSON.stringify(5));
  });
});
