/**
 * Orovi — Service Worker.
 *
 * Caches static shell assets and serves an offline fallback.
 * Dynamic API data is NOT cached; the backend remains the single
 * source of truth.
 *
 * Version is bumped whenever a deployment ships. The activate event
 * cleans up stale caches so users never see an old shell with new API
 * data for long.
 */
const CACHE_NAME = "orovi-v1.5.1";

/**
 * Static assets to precache. These are the files the app needs to
 * render its shell and the offline fallback page.
 */
const PRECACHE_ASSETS = [
  "/offline.html",
  "/icon.svg",
  "/icon-maskable.svg",
];

/**
 * Listen for client messages (e.g. skip waiting on update).
 */
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

/**
 * Install: precache the static shell and offline fallback.
 */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

/**
 * Activate: claim clients immediately and remove old caches.
 */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/**
 * Fetch: serve cached shell/fallback assets; never cache API calls.
 */
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 0. Writes and streaming requests bypass the SW entirely: POST /
  // PUT / PATCH / DELETE go straight to the network so a service
  // worker proxy can never tear down, buffer, or re-cache a request
  // with a body (streaming AI chat in particular must stay untouched).
  if (request.method !== "GET") {
    return;
  }

  // 1. API and dynamic routes: network only.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/supabase/") || request.headers.has("RSC") || url.searchParams.has("_rsc")) {
    event.respondWith(
      fetch(request).catch(() => {
        if (request.mode === "navigate") {
          return caches.match("/offline.html").then((cached) => cached ?? new Response("Offline", { status: 503 }));
        }
        return new Response("Offline", { status: 503 });
      }),
    );
    return;
  }

  // 2. Navigation requests: network first, fallback to offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        // An HTTP error is an online response. Preserve it so a missing
        // route or server failure is not disguised as an offline device.
        .catch(() =>
          caches
            .match("/offline.html")
            .then((cached) => cached ?? new Response("Offline", { status: 503 })),
        ),
    );
    return;
  }

  // 3. Cache only static same-origin resources. App-router payloads and
  // private account responses must never survive a sign-out.
  if (url.origin !== self.location.origin || !["script", "style", "font", "image"].includes(request.destination)) return;

  // Static assets use the network first so stable chunk names from a
  // development preview cannot mismatch fresh server-rendered HTML.
  // Static assets: network first. Serve the cached copy
  // instantly for speed, but always refresh it from the network in
  // the background so code updates land on the next visit. Fall back
  // to the cache when offline; the /api/* branch above already
  // handles API requests.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached ?? new Response("Offline", { status: 503 }));
      return network;
    }),
  );
});
