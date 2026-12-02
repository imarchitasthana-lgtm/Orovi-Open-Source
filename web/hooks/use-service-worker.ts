"use client";

import { useEffect, useState } from "react";

export interface ServiceWorkerState {
  /** True when a service worker is registered and controlling the page. */
  registered: boolean;
  /** True when a new version of the service worker is waiting to activate. */
  waiting: boolean;
  /** Call to skip waiting and activate the new service worker. */
  update: () => void;
  /** Human-readable status for debugging. */
  status: "pending" | "registered" | "waiting" | "error";
  /** Error encountered during registration. */
  error?: Error;
}

/**
 * Registers `/sw.js` and notifies the caller of its state.
 *
 * Phase 10.2 uses this hook in the PWA provider so the app can
 * surface update prompts and offline status without blocking render.
 */
export function useServiceWorker(): ServiceWorkerState {
  const [state, setState] = useState<ServiceWorkerState>({
    registered: false,
    waiting: false,
    update: () => {},
    status: "pending",
  });

  useEffect(() => {
    // Development never registers the service worker: the dev server's
    // chunk names are stable and hot-reloaded, so an SW (even with
    // stale-while-revalidate) serves stale bundles and its
    // controllerchange → reload can tear down in-flight requests
    // (streaming AI chat included). The offline/PWA story is a
    // production concern only.
    if (process.env.NODE_ENV !== "production") {
      let cancelled = false;
      if ("serviceWorker" in navigator) {
        void navigator.serviceWorker
          .getRegistrations()
          .then(async (registrations) => {
            let removed = false;
            for (const registration of registrations) {
              const worker = registration.active ?? registration.waiting ?? registration.installing;
              if (worker && new URL(worker.scriptURL).pathname === "/sw.js") {
                removed = (await registration.unregister()) || removed;
              }
            }
            if ("caches" in window) {
              const names = await caches.keys();
              await Promise.all(
                names
                  .filter((name) => name.startsWith("orovi-"))
                  .map((name) => caches.delete(name)),
              );
            }
            if (!cancelled && removed && navigator.serviceWorker.controller)
              window.location.reload();
          })
          .catch(() => {});
      }
      return () => {
        cancelled = true;
      };
    }
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      setState((prev) => ({
        ...prev,
        status: "error",
        error: new Error("Service workers are not supported."),
      }));
      return;
    }

    let registration: ServiceWorkerRegistration | null = null;

    const onControllerChange = () => {
      // A new worker has taken control; refresh so the user gets the
      // updated shell without a stale cache mismatch.
      if (typeof window !== "undefined") {
        window.location.reload();
      }
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const handleUpdate = () => {
      if (registration?.waiting) {
        setState((prev) => ({ ...prev, waiting: true, status: "waiting" }));
      }
    };

    const register = async () => {
      try {
        registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });

        setState((prev) => ({
          ...prev,
          registered: true,
          status: registration?.waiting ? "waiting" : "registered",
          // Always read from the live registration so this callback
          // works even when a new worker enters the "waiting" state
          // after the initial registration.
          update: () => registration?.waiting?.postMessage({ type: "SKIP_WAITING" }),
        }));

        registration.addEventListener("updatefound", () => {
          const worker = registration?.installing;
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              setState((prev) => ({ ...prev, waiting: true, status: "waiting" }));
            }
          });
        });

        handleUpdate();
      } catch (error) {
        setState((prev) => ({
          ...prev,
          status: "error",
          error: error instanceof Error ? error : new Error(String(error)),
        }));
      }
    };

    register();

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  return state;
}
