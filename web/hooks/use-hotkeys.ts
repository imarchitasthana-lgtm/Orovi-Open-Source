"use client";

import { useEffect } from "react";

/**
 * Global hotkey bindings.
 *
 * `chords` is an array of normalized key strings. The supported
 * modifier names are: `mod` (Cmd on macOS, Ctrl elsewhere),
 * `cmd`, `ctrl`, `alt`, `shift`. The non-modifier portion matches
 * `event.key` ignoring case.
 *
 * Phase 1.2 hooks this into the AppShell; the future command palette
 * registers here, as does Escape-to-close for any dialog-owned
 * surface.
 *
 * Example:
 *   useHotkeys([["mod+k", () => cmdk.toggle()]]);
 */
export type HotkeyHandler = (e: KeyboardEvent) => void;
export type HotkeyChord = string;

export interface UseHotkeysOptions {
  /** When false, hotkeys do not fire while an input/textarea/contenteditable has focus. Default true. */
  allowInInput?: boolean;
}

function normalize(event: KeyboardEvent): string {
  const isMac =
    typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  const parts: string[] = [];
  if (event.metaKey) parts.push(isMac ? "cmd" : "meta");
  if (event.ctrlKey) parts.push("ctrl");
  if (event.altKey) parts.push("alt");
  if (event.shiftKey) parts.push("shift");
  parts.push(event.key.toLowerCase());
  return parts.join("+");
}

/**
 * Expand the platform-agnostic `mod` token to the actual modifier
 * expected on the current platform (Cmd on macOS, Ctrl elsewhere).
 */
function expandModChord(chord: string, isMac: boolean): string {
  const replacement = isMac ? "cmd" : "ctrl";
  return chord
    .split("+")
    .map((part) => (part === "mod" ? replacement : part))
    .join("+");
}

function isInputTarget(event: KeyboardEvent): boolean {
  if (!(event.target instanceof HTMLElement)) return false;
  const tag = event.target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    event.target.isContentEditable
  );
}

export function useHotkeys(
  chords: ReadonlyArray<readonly [HotkeyChord, HotkeyHandler]>,
  enabled = true,
  options: UseHotkeysOptions = {},
): void {
  const { allowInInput = true } = options;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const isMac =
      typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

    const handler = (event: KeyboardEvent) => {
      if (!allowInInput && isInputTarget(event)) return;
      const pressed = normalize(event);
      for (const [chord, onTrigger] of chords) {
        const target = expandModChord(chord.toLowerCase(), isMac);
        if (target === pressed && pressed !== "shift") {
          event.preventDefault();
          onTrigger(event);
          return;
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [chords, enabled, allowInInput]);
}
