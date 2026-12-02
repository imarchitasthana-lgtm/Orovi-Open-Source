import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useHotkeys } from "@/hooks/use-hotkeys";

function mockMacPlatform() {
  Object.defineProperty(window.navigator, "platform", {
    configurable: true,
    get: () => "MacIntel",
  });
}

function fireKey(
  key: string,
  modifiers: { metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean; shiftKey?: boolean } = {},
  target: EventTarget | null = window,
): void {
  act(() => {
    (target ?? window).dispatchEvent(
      new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...modifiers,
      }),
    );
  });
}

describe("useHotkeys", () => {
  it("invokes the handler when the chord matches", () => {
    mockMacPlatform();
    const handler = vi.fn();
    renderHook(() => useHotkeys([["mod+k", handler]]));
    fireKey("k", { metaKey: true }, document.body);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("does not invoke the handler when modifiers do not match", () => {
    mockMacPlatform();
    const handler = vi.fn();
    renderHook(() => useHotkeys([["mod+k", handler]]));
    fireKey("k", {}, document.body);
    expect(handler).not.toHaveBeenCalled();
  });

  it("normalises ctrl on non-mac platforms", () => {
    Object.defineProperty(window.navigator, "platform", { configurable: true, get: () => "Linux" });
    const handler = vi.fn();
    renderHook(() => useHotkeys([["mod+k", handler]]));
    fireKey("k", { ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("skips input targets when allowInInput is false", () => {
    mockMacPlatform();
    const handler = vi.fn();
    renderHook(() => useHotkeys([["mod+k", handler]], true, { allowInInput: false }));
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireKey("k", { metaKey: true }, input);
    expect(handler).not.toHaveBeenCalled();
    document.body.removeChild(input);
  });

  it("fires in input target when allowInInput is true", () => {
    const handler = vi.fn();
    renderHook(() => useHotkeys([["mod+k", handler]], true, { allowInInput: true }));
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireKey("k", { metaKey: true }, input);
    expect(handler).toHaveBeenCalledTimes(1);
    document.body.removeChild(input);
  });
});
