import "@testing-library/jest-dom/vitest";

// Pin the test timezone so date/time formatting assertions are stable.
process.env.TZ = "UTC";

// jsdom default does not implement `matchMedia` — many hooks and
// components depend on it. Install a noop shim so unit tests do not
// accidentally trigger layout thrash during render.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

// cmdk and several Radix primitives require ResizeObserver at render time.
if (typeof window !== "undefined" && typeof window.ResizeObserver === "undefined") {
  window.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// cmdk and Radix Select scroll active items into view.
if (typeof Element !== "undefined" && typeof Element.prototype.scrollIntoView !== "function") {
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    value: () => {},
  });
}

// ScrollArea uses scrollTo on its viewport in tests.
if (typeof window !== "undefined" && typeof window.HTMLElement !== "undefined") {
  const originalScrollTo = window.HTMLElement.prototype.scrollTo;
  if (!originalScrollTo) {
    Object.defineProperty(window.HTMLElement.prototype, "scrollTo", {
      value: function scrollTo(this: HTMLElement) {
        // no-op for jsdom
      },
      writable: true,
    });
  }
}

// navigator.clipboard is used by copy-to-clipboard UI.
if (typeof navigator !== "undefined" && !navigator.clipboard) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    writable: true,
    value: {
      writeText: () => Promise.resolve(undefined),
      readText: () => Promise.resolve(""),
    },
  });
}

// Radix Select (used by our Select component) calls pointer-capture APIs.
if (typeof Element !== "undefined") {
  if ("hasPointerCapture" in Element.prototype === false) {
    Object.defineProperty(Element.prototype, "hasPointerCapture", {
      value: () => false,
    });
  }
  if ("setPointerCapture" in Element.prototype === false) {
    Object.defineProperty(Element.prototype, "setPointerCapture", {
      value: () => {},
    });
  }
  if ("releasePointerCapture" in Element.prototype === false) {
    Object.defineProperty(Element.prototype, "releasePointerCapture", {
      value: () => {},
    });
  }
}
