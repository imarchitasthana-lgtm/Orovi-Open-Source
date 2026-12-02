"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toast } from "@/components/ui/toast-helpers";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface UseMockPreferenceSaveOptions<T> {
  initialValue: T;
  label: string;
  delay?: number;
  failureRate?: number;
}

export interface UseMockPreferenceSaveResult<T> {
  value: T;
  setValue: (next: T) => void;
  status: SaveStatus;
}

/**
 * Mock preference-save hook.
 *
 * Simulates the full save experience for settings whose backend
 * endpoints are not yet implemented:
 *   - optimistic state update
 *   - saving indicator
 *   - success toast
 *   - occasional (configurable) failure with error toast + rollback
 *
 * Once the real backend endpoints land, this hook can be swapped for
 * a real mutation hook without changing the component API.
 */
export function useMockPreferenceSave<T>(
  options: UseMockPreferenceSaveOptions<T>,
): UseMockPreferenceSaveResult<T> {
  const { initialValue, label, delay = 800, failureRate = 0.05 } = options;

  const [value, setValue] = useState<T>(initialValue);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const pendingValueRef = useRef<T>(initialValue);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const setValueAndSave = useCallback(
    (next: T) => {
      pendingValueRef.current = value;
      setValue(next);
      setStatus("saving");

      timeoutRef.current = setTimeout(() => {
        const shouldFail = Math.random() < failureRate;
        if (shouldFail) {
          setValue(pendingValueRef.current);
          setStatus("error");
          toast.error(`${label} could not be saved`, {
            description: "Please try again.",
          });
        } else {
          setStatus("saved");
          toast.success(`${label} saved`);
        }
      }, delay);
    },
    [delay, failureRate, label, value],
  );

  return {
    value,
    setValue: setValueAndSave,
    status,
  };
}
