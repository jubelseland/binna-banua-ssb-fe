/* eslint-disable no-undef */
// Service worker tunggal aplikasi: cache offline + push notification Firebase.
// Version: 2.0.0 - gabungan sw.js (cache) dan firebase-messaging-sw.js (push), karena satu scope
// hanya bisa dipegang satu service worker. Daftarkan selalu lewat lib/pwa/service-worker.ts.

// ===================== Cache offline =====================

const CACHE_NAME = "bbfc-pwa-v12";
const MEDIA_CACHE = "bbfc-media-v12";
const PRECACHE_URLS = [
  "/offline",
  "/manifest.webmanifest",
  "/favicon.png",
  "/favicon-32x32.png",
  "/icon-192x192.png",
  "/icon-512x512.png",
  "/apple-touch-icon.png",
  "/pdf.worker.min.mjs",
  "/sounds/notifikasi.wav",
];

function isStaticAsset(url) {
  return /\.(png|jpe?g|webp|gif|svg|ico|avif|pdf|docx?|mjs|woff2?|wav|mp3|ogg)$/i.test(url.pathname);
}

function stableMediaKey(requestUrl) {
  const url = new URL(requestUrl);
  const remote = url.searchParams.get("url") || "";
  const path = url.searchParams.get("path") || "";

  try {
    if (remote) {
      const inner = new URL(remote);
      const objectPath = `${inner.origin}${inner.pathname}`;
      return `${url.origin}/api/pwa-media?key=${encodeURIComponent(objectPath)}`;
    }
  } catch {
    // fall through
  }

  if (path) {
    return `${url.origin}/api/pwa-media?path=${encodeURIComponent(path.replace(/^\/+/, ""))}`;
  }

  return requestUrl;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        const core = PRECACHE_URLS.filter((item) => item !== "/pdf.worker.min.mjs");
        await cache.addAll(core);
        await cache.add("/pdf.worker.min.mjs").catch(() => undefined);
      })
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
            .filter((key) => key !== CACHE_NAME && key !== MEDIA_CACHE)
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

  if (url.pathname.startsWith("/_next/")) return;
  if (url.pathname.includes("__nextjs")) return;

  if (url.pathname === "/pdf.worker.min.mjs") {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  if (url.pathname === "/api/pwa-media") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(MEDIA_CACHE);
        const key = stableMediaKey(request.url);
        const cached = await cache.match(key);
        const refresh = fetch(request)
          .then(async (response) => {
            if (response.ok) await cache.put(key, response.clone());
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(refresh);
          return cached;
        }

        const fresh = await refresh;
        if (fresh) return fresh;
        return new Response(null, { status: 503 });
      })()
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return;
  if (request.destination === "image" || isStaticAsset(url)) return;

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
    (async () => {
      try {
        return await fetch(request);
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        return new Response("Offline", {
          status: 503,
          statusText: "Service Unavailable",
        });
      }
    })()
  );
});

// ===================== Push notification =====================
// Listener "push" didaftarkan sebelum Firebase SDK dimuat supaya stopImmediatePropagation
// menghentikan listener bawaan SDK.

// 1. Helper untuk membersihkan tag HTML (<p>, <br>, <strong>, dll)
function cleanNotificationText(val, fallback = "") {
  if (!val) return fallback;
  let text = String(val).trim();
  text = text
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ");
  // Hapus semua tag HTML
  text = text.replace(/<[^>]*>/g, " ");
  text = text.replace(/\s+/g, " ").trim();
  return text || fallback;
}

// 2. Intersep Event Push Native
self.addEventListener("push", (event) => {
  // Hentikan listener bawaan Firebase SDK agar tidak memunculkan notifikasi mentah dengan tag <p>
  event.stopImmediatePropagation();

  const handlePush = async () => {
    let raw = {};
    if (event.data) {
      try {
        raw = event.data.json();
      } catch {
        try {
          raw = { notification: { body: event.data.text() } };
        } catch {
          raw = {};
        }
      }
    }

    const rawTitle =
      raw.notification?.title ||
      raw.data?.title ||
      raw.title;

    const rawBody =
      raw.notification?.body ||
      raw.data?.body ||
      raw.body;

    const title = cleanNotificationText(rawTitle, "Binna Banua FC");
    const body = cleanNotificationText(rawBody, "Ada notifikasi baru untuk Anda.");

    const origin = self.location ? self.location.origin : "";
    const icon =
      raw.notification?.icon ||
      raw.data?.icon ||
      (origin ? `${origin}/icon-192x192.png` : "/icon-192x192.png");

    const badge = origin ? `${origin}/favicon-32x32.png` : "/favicon-32x32.png";

    const url =
      raw.data?.click_action ||
      raw.data?.url ||
      raw.fcmOptions?.link ||
      "/siswa/notifikasi";

    // 1. Teruskan ke tab aplikasi yang aktif (jika ada) agar Toast & refresh state berjalan
    try {
      const windowClients = await clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windowClients) {
        client.postMessage({
          type: "FOREGROUND_NOTIFICATION",
          payload: {
            title,
            body,
            icon,
            url,
            data: raw.data || {},
          },
        });
      }
    } catch (clientErr) {
      console.warn("[sw.js] Failed to postMessage to clients:", clientErr);
    }

    const uniqueTag =
      raw.data?.id || raw.messageId
        ? String(raw.data?.id || raw.messageId)
        : "bbfc-notif-" + Date.now();

    // 2. Munculkan System Notification Popup (OS banner di Windows / Android)
    const options = {
      body,
      icon,
      badge,
      sound: "/sounds/notifikasi.wav",
      silent: false, // Wajib false agar sistem membunyikan suara
      renotify: true, // Wajib true agar browser tidak membungkam notifikasi berturut-turut
      requireInteraction: true, // WAJIB TRUE agar banner popup tetap muncul di layar & tidak langsung hilang
      vibrate: [200, 100, 200],
      tag: uniqueTag,
      data: {
        ...raw.data,
        url,
      },
    };

    try {
      await self.registration.showNotification(title, options);
    } catch (showErr) {
      console.error("[sw.js] showNotification failed:", showErr);
    }
  };

  event.waitUntil(handlePush());
});

// Config Firebase dibawa di query string URL pendaftaran (lihat APP_SERVICE_WORKER_URL di
// lib/pwa/service-worker.ts), jadi satu file ini dipakai staging maupun production tanpa nilai hardcode.
const swParams = new URL(self.location.href).searchParams;
const firebaseConfig = {
  apiKey: swParams.get("apiKey") || "",
  authDomain: swParams.get("authDomain") || "",
  projectId: swParams.get("projectId") || "",
  storageBucket: swParams.get("storageBucket") || "",
  messagingSenderId: swParams.get("messagingSenderId") || "",
  appId: swParams.get("appId") || "",
};

const hasFirebaseConfig = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId,
);

// Tanpa config, push tetap tampil lewat listener "push" di atas; SDK dan handler cadangannya dilewati.
let messaging = null;

if (hasFirebaseConfig) {
  importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js");

  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  messaging = firebase.messaging();
}

// Handler cadangan FCM (dipakai SDK bila listener "push" di atas tidak menangani event)
messaging?.onBackgroundMessage((payload) => {

  const rawTitle =
    payload.notification?.title ||
    payload.data?.title;

  const rawBody =
    payload.notification?.body ||
    payload.data?.body;

  const title = cleanNotificationText(rawTitle, "Binna Banua FC");
  const body = cleanNotificationText(rawBody, "Ada notifikasi baru untuk Anda.");

  const origin = self.location ? self.location.origin : "";
  const icon =
    payload.notification?.icon ||
    payload.data?.icon ||
    (origin ? `${origin}/icon-192x192.png` : "/icon-192x192.png");

  const badge = origin ? `${origin}/favicon-32x32.png` : "/favicon-32x32.png";

  const url =
    payload.data?.click_action ||
    payload.data?.url ||
    payload.fcmOptions?.link ||
    "/siswa/notifikasi";

  clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
    for (const client of windowClients) {
      client.postMessage({
        type: "FOREGROUND_NOTIFICATION",
        payload: {
          title,
          body,
          icon,
          url,
          data: payload.data || {},
        },
      });
    }
  });

  const uniqueTag =
    payload.data?.id || payload.messageId
      ? String(payload.data?.id || payload.messageId)
      : "bbfc-notif-" + Date.now();

  const notificationOptions = {
    body,
    icon,
    badge,
    sound: "/sounds/notifikasi.wav",
    silent: false,
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 100, 200],
    tag: uniqueTag,
    data: {
      ...payload.data,
      url,
    },
  };

  return self.registration.showNotification(title, notificationOptions);
});

// Listener klik notifikasi
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/siswa/notifikasi";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ("focus" in client) {
            client.focus();
            if (client.url !== targetUrl && "navigate" in client) {
              client.navigate(targetUrl);
            }
            return;
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(targetUrl);
        }
      })
  );
});
