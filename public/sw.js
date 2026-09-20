const CACHE_NAME = "bbfc-pwa-v2";
const PRECACHE_URLS = [
  "/offline",
  "/manifest.webmanifest",
  "/favicon.png",
  "/favicon-32x32.png",
  "/icon-192x192.png",
  "/icon-512x512.png",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Jangan intercept request internal Next.js, chunks, fonts, atau API
  if (url.pathname.startsWith("/_next/")) return;
  if (url.pathname.includes("__nextjs")) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offlineCached = await caches.match("/offline");
        if (offlineCached) return offlineCached;
        const rootCached = await caches.match("/");
        if (rootCached) return rootCached;
        return new Response("Koneksi terputus. Buka kembali saat online.", {
          status: 503,
          statusText: "Service Unavailable",
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok && url.pathname.match(/\.(png|jpg|jpeg|webp|svg|woff2)$/i)) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      } catch {
        return new Response("", { status: 408, statusText: "Request Timeout" });
      }
    })
  );
});
