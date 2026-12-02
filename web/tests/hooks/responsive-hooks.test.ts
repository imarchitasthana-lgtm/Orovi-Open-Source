/**
 * Orovi — Responsive hooks contract tests.
 *
 * The hooks all share a SSR-safe pattern: return fallback during
 * SSR/first paint, then re-emit on `useEffect` once matchMedia +
 * ResizeObserver / `getComputedStyle` are available. Tests pin
 * the post-mount contract — `renderHook` flushes effects
 * synchronously before `result.current` is read, so the
 * SSR-fallback state is documented in source comments rather
 * than via before-render inspection.
 */

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  useContainerQuery,
  useOrientation,
  usePreferredInputMode,
  useSafeAreaInsets,
  useTouchCapability,
} from "@/hooks";

type Listener = (e: MediaQueryListEvent) => void;

interface MockedMQL {
  matches: boolean;
  media: string;
  addEventListener: (type: string, l: Listener) => void;
  removeEventListener: (type: string, l: Listener) => void;
}

/**
 * Install a fresh matchMedia mock for every test. The mock
 * returns a deterministic per-query result + listener registry so
 * tests can pin spec values and trigger changes via `fire`.
 */
function installMockMatchMedia(map: Record<string, boolean>) {
  const listenersByQuery: Record<string, Set<Listener>> = {};
  const mqlByQuery: Record<string, MockedMQL> = {};
  for (const query of Object.keys(map)) {
    const mql: MockedMQL = {
      matches: map[query]!,
      media: query,
      addEventListener: (_t, l) => {
        if (!listenersByQuery[query]) listenersByQuery[query] = new Set();
        listenersByQuery[query].add(l);
      },
      removeEventListener: (_t, l) => {
        listenersByQuery[query]?.delete(l);
      },
    };
    mqlByQuery[query] = mql;
  }
  window.matchMedia = ((query: string) => {
    if (!mqlByQuery[query]) {
      return {
        matches: false,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      } as MockedMQL;
    }
    return mqlByQuery[query];
  }) as typeof window.matchMedia;

  const fire = (query: string, matches: boolean) => {
    const mql = mqlByQuery[query];
    if (!mql) return;
    mql.matches = matches;
    listenersByQuery[query]?.forEach((l) =>
      l({ matches, media: query } as MediaQueryListEvent),
    );
  };

  return { mql: mqlByQuery, fire };
}

function installMockResizeObserver() {
  type Cb = () => void;
  const subscribers: Cb[] = [];
  class RO {
    cb: Cb;
    constructor(cb: Cb) {
      this.cb = cb;
      subscribers.push(cb);
    }
    observe() {}
    disconnect() {
      const i = subscribers.indexOf(this.cb);
      if (i >= 0) subscribers.splice(i, 1);
    }
  }
  (window as any).ResizeObserver = RO;
  return {
    fire: () => subscribers.forEach((cb) => cb()),
  };
}

function installMockComputedStyle(values: Record<string, string>) {
  (window as any).getComputedStyle = vi.fn().mockImplementation(() => ({
    getPropertyValue: (k: string) => values[k] ?? "0px",
  }));
}

beforeEach(() => {
  // jsdom provides a stub window but `matchMedia` is absent in
  // vitest's environment — install fresh state for every test.
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 900 });
  installMockMatchMedia({});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useOrientation", () => {
  it("post-mount orientation matches window aspect ratio (landscape baseline)", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 900 });
    const { result } = renderHook(() => useOrientation());
    // 1440 × 900 → wide → landscape.
    expect(result.current).toBe("landscape");
  });

  it("post-mount orientation flips when matchMedia portrait flips", () => {
    const { fire } = installMockMatchMedia({ "(orientation: portrait)": false });
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 900 });
    const { result } = renderHook(() => useOrientation());
    expect(result.current).toBe("landscape");

    Object.defineProperty(window, "innerWidth", { configurable: true, value: 800 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 1200 });
    fire("(orientation: portrait)", true);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe("portrait");
  });
});

describe("useTouchCapability", () => {
  it("post-mount returns desktop / precision defaults", () => {
    installMockMatchMedia({
      "(pointer: coarse)": false,
      "(hover: hover)": true,
      "(any-pointer: fine)": true,
      "(any-hover: hover)": true,
    });
    const { result } = renderHook(() => useTouchCapability());
    expect(result.current.coarse).toBe(false);
    expect(result.current.canHover).toBe(true);
    expect(result.current.anyFine).toBe(true);
    expect(result.current.anyHover).toBe(true);
  });

  it("post-mount reflects coarse pointer once matchMedia resolves", () => {
    installMockMatchMedia({
      "(pointer: coarse)": true,
      "(hover: hover)": false,
      "(any-pointer: fine)": false,
      "(any-hover: hover)": false,
    });
    const { result } = renderHook(() => useTouchCapability());
    expect(result.current.coarse).toBe(true);
    expect(result.current.canHover).toBe(false);
    expect(result.current.anyFine).toBe(false);
  });
});

describe("usePreferredInputMode", () => {
  it("post-mount returns precision_primary on desktop matchMedia", () => {
    installMockMatchMedia({
      "(pointer: coarse)": false,
      "(hover: hover)": true,
      "(any-pointer: fine)": true,
      "(any-hover: hover)": true,
      "(prefers-reduced-motion: reduce)": false,
      "(display-mode: standalone)": false,
    });
    const { result } = renderHook(() => usePreferredInputMode());
    expect(result.current.profile).toBe("precision_primary");
  });

  it("post-mount returns touch_primary when pointer is coarse", () => {
    installMockMatchMedia({
      "(pointer: coarse)": true,
      "(hover: hover)": false,
      "(any-pointer: fine)": false,
      "(any-hover: hover)": false,
      "(prefers-reduced-motion: reduce)": false,
      "(display-mode: standalone)": false,
    });
    const { result } = renderHook(() => usePreferredInputMode());
    expect(result.current.profile).toBe("touch_primary");
  });
});

describe("useSafeAreaInsets", () => {
  it("post-mount returns zeros when none declared", () => {
    installMockComputedStyle({});
    const { result } = renderHook(() => useSafeAreaInsets());
    expect(result.current).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  });

  it("post-mount reads insets from getComputedStyle env() values", () => {
    installMockComputedStyle({
      "env(safe-area-inset-top)": "44px",
      "env(safe-area-inset-bottom)": "34px",
      "env(safe-area-inset-left)": "0px",
      "env(safe-area-inset-right)": "0px",
    });
    const { result } = renderHook(() => useSafeAreaInsets());
    expect(result.current.top).toBe(44);
    expect(result.current.bottom).toBe(34);
  });
});

describe("useContainerQuery", () => {
  it("returns 'xs' when element ref is null at mount", () => {
    installMockResizeObserver();
    const ref = { current: null } as any;
    const { result } = renderHook(() => useContainerQuery(ref));
    expect(result.current).toBe("xs");
  });

  it("classifies element width into breakpoints via ResizeObserver", () => {
    installMockResizeObserver();
    const el = document.createElement("div");
    Object.defineProperty(el, "getBoundingClientRect", {
      value: () => ({ width: 1024, height: 600, top: 0, left: 0, right: 1024, bottom: 600, x: 0, y: 0, toJSON() {} }),
    });
    const ref = { current: el } as any;
    const { result } = renderHook(() => useContainerQuery(ref));
    // 1024px is exactly `lg` boundary in the closed breakpoint table.
    expect(result.current).toBe("lg");
  });
});
