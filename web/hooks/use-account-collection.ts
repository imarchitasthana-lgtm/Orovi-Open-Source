"use client";

import { useCallback, useState, type SetStateAction } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { readPrincipal } from "@/lib/auth/session";
import { readStored, writeStored } from "@/lib/utils/storage";

/** Private collections never adopt legacy data whose owner is unknown. */
export function useAccountCollection<T>(key: string, valid: (value: unknown) => value is T) {
  const { principal } = useAuth();
  const owner = principal?.profile_id ?? null;
  const load = () => {
    if (typeof window !== "undefined") {
      try { window.localStorage.removeItem(key); } catch { /* storage unavailable */ }
    }
    return owner ? readStored<T>(`${key}:${owner}`).filter(valid) : [];
  };
  const [snapshot, setSnapshot] = useState(() => ({ owner, items: load() }));
  let items = snapshot.items;
  if (snapshot.owner !== owner) {
    items = load();
    setSnapshot({ owner, items });
  }

  const setItems = useCallback((update: SetStateAction<T[]>) => {
    // An old event or async response must never persist into a new session.
    if (!owner || readPrincipal()?.profile_id !== owner) return;
    setSnapshot((previous) => {
      if (previous.owner !== owner || readPrincipal()?.profile_id !== owner) return previous;
      const next = typeof update === "function" ? update(previous.items) : update;
      writeStored(`${key}:${owner}`, next);
      return { owner, items: next };
    });
  }, [key, owner]);

  return [items, setItems] as const;
}
