"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast-helpers";
import { getPreferences, savePreferences } from "@/lib/api/preferences";

export type SaveStatus = "idle" | "saving" | "saved" | "error";
export function usePreferenceSave<T>({ initialValue, label, key }: {
  initialValue: T; label: string; key?: string; delay?: number;
}) {
  const preferenceKey = key ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/_$/, "");
  const [value, setValue] = useState<T>(initialValue);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const persisted = useRef(initialValue);
  const generation = useRef(0);
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    const controller = new AbortController();
    const current = generation.current;
    getPreferences(controller.signal).then((values) => {
      if (controller.signal.aborted || current !== generation.current) return;
      const loaded = values[preferenceKey];
      if (loaded !== undefined && typeof loaded === typeof initialValue) {
        persisted.current = loaded as T;
        setValue(loaded as T);
      }
    }).catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => { controller.abort(); generation.current++; };
  }, [preferenceKey]);
  const setValueAndSave = useCallback((next: T) => {
    const current = ++generation.current;
    setValue(next);
    setStatus("saving");
    // Serialize rapid changes so an older write cannot overwrite the latest choice.
    queue.current = queue.current.then(async () => {
      try {
        await savePreferences({ [preferenceKey]: next });
        persisted.current = next;
        if (current !== generation.current) return;
        setStatus("saved");
        toast.success(`${label} saved`);
      } catch {
        if (current !== generation.current) return;
        setValue(persisted.current);
        setStatus("error");
        toast.error(`${label} could not be saved`, { description: "Please try again." });
      }
    });
  }, [label, preferenceKey]);
  return { value, setValue: setValueAndSave, status };
}
