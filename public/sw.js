/**
 * Valencia Atelier • Service Worker & Pyrenees Offline PWA Cache
 * Version: 1.0.0
 *
 * Implements:
 * - Pre-caching of core application shell
 * - Cache-First strategy for static assets, fonts, icons, stylesheets
 * - Network-First for pages and APIs, except export downloads, which always go to the network
 * - Offline fallback when crossing network dead zones in the Pyrenees
 */

// One version for both caches: cached pages name script files that only the matching static cache holds.
const CACHE_VERSION = "v2";
const STATIC_CACHE = `vlc-static-${CACHE_VERSION}`;
const DOSSIERS_CACHE = `vlc-dossiers-${CACHE_VERSION}`;

const ALL_CACHES = [STATIC_CACHE, DOSSIERS_CACHE];

const PRECACHE_ASSETS = [
  "/",
  "/manifest.json",
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

// Install Event — precache core application shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => {
        return cache.addAll(PRECACHE_ASSETS);
      })
      .then(() => self.skipWaiting())
      .catch((err) => {
        console.warn("[SW] Precache failed during install:", err);
      })
  );
});

// Activate Event — prune old caches & claim clients immediately
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (!ALL_CACHES.includes(cacheName)) {
              console.log("[SW] Deleting old cache:", cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Helper: Check if URL is a static asset
function isStaticAsset(url) {
  if (
    url.includes("/_next/static/") ||
    url.includes("/icons/") ||
    url.includes("/mockups/") ||
    url.includes("fonts.googleapis.com") ||
    url.includes("fonts.gstatic.com")
  ) {
    return true;
  }
  const cleanUrl = url.split("?")[0].toLowerCase();
  return /\.(css|js|woff|woff2|ttf|eot|svg|png|jpg|jpeg|gif|webp|ico)$/.test(cleanUrl);
}

// Fetch Event — intelligent routing
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Only handle GET requests
  if (request.method !== "GET") return;

  const url = request.url;

  // Ignore unsupported protocols (e.g. chrome-extension://)
  if (!url.startsWith("http://") && !url.startsWith("https://")) return;

  if (new URL(url).pathname.startsWith("/api/export/")) return;

  // 2. Static Assets (fonts, scripts, icons, CSS) -> Cache-First in STATIC_CACHE
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) => {
        return cache.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          });
        });
      })
    );
    return;
  }

  // 3. Navigation HTML & Statutory Dossiers/APIs -> Network-First / SWR with Offline Fallback
  event.respondWith(
    caches.open(DOSSIERS_CACHE).then((cache) => {
      return fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        })
        .catch(() => {
          return cache.match(request).then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse;
            }
            // If navigating to an HTML page and network fails, fall back to cached shell
            if (request.mode === "navigate") {
              return caches.match("/");
            }
            return new Response("Offline. Reconnect and try again. / Brak internetu. Połącz się i spróbuj ponownie.", {
              status: 503,
              statusText: "Service Unavailable Offline",
              headers: { "Content-Type": "text/plain" },
            });
          });
        });
    })
  );
});
