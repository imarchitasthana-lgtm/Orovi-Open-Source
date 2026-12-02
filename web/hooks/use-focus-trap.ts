"use client";

import { useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "a[href]",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex=\"-1\"])",
].join(", ");

/**
 * Trap focus inside a container while `active` is true.
 *
 * - Moves focus to the first focusable element when activated.
 * - Cycles Tab / Shift+Tab within the container.
 * - Ignores hidden or aria-hidden focusables.
 */
export function useFocusTrap<T extends HTMLElement>(containerRef: React.RefObject<T | null>, active: boolean) {
  const firstRender = useRef(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !active) {
      firstRender.current = true;
      return;
    }

    if (firstRender.current) {
      const focusables = getVisibleFocusables(container!);
      const target = focusables[0] ?? container;
      target.focus({ preventScroll: true });
      firstRender.current = false;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab") return;

      const focusables = getVisibleFocusables(container!);
      if (focusables.length === 0) return;

      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const activeElement = document.activeElement;

      if (event.shiftKey) {
        if (activeElement === first || !container!.contains(activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (activeElement === last || !container!.contains(activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    container.addEventListener("keydown", handleKeyDown);
    return () => container.removeEventListener("keydown", handleKeyDown);
  }, [active, containerRef]);
}

function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.getAttribute("aria-hidden") === "true") return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    return true;
  });
}
