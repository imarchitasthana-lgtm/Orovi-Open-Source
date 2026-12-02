"use client";

import { useEffect, useRef } from "react";

import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect";

/**
 * Strongly-typed `addEventListener` hook.
 *
 * Works on `window`, `document`, and any `Element`. The handler is
 * the latest reference thanks to `useEvent`-style ref-stabilisation
 * so the effect re-runs only when `eventName` / `element` change.
 *
 * Pass `element = null` to skip subscription.
 */
export function useEventListener<K extends keyof WindowEventMap>(
  eventName: K,
  handler: (event: WindowEventMap[K]) => void,
  element?: Window | null,
): void;

export function useEventListener<K extends keyof DocumentEventMap>(
  eventName: K,
  handler: (event: DocumentEventMap[K]) => void,
  element: Document,
): void;

export function useEventListener<K extends keyof HTMLElementEventMap, T extends HTMLElement = HTMLElement>(
  eventName: K,
  handler: (event: HTMLElementEventMap[K]) => void,
  element: T | null,
): void;

export function useEventListener(
  eventName: string,
  handler: (event: Event) => void,
  element: EventTarget | null = typeof window !== "undefined" ? window : null,
): void {
  const savedHandler = useRef(handler);

  useIsomorphicLayoutEffect(() => {
    savedHandler.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!element || typeof (element as { addEventListener?: unknown }).addEventListener !== "function") {
      return;
    }
    const listener = (event: Event) => savedHandler.current(event);
    (element as EventTarget).addEventListener(eventName, listener);
    return () => (element as EventTarget).removeEventListener(eventName, listener);
  }, [eventName, element]);
}
