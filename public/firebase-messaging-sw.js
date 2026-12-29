/* eslint-disable no-undef */
// Service Worker Version: 1.0.8 - Firebase config from the registration URL instead of hardcoded staging values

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
      console.warn("[firebase-messaging-sw.js] Failed to postMessage to clients:", clientErr);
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
      console.error("[firebase-messaging-sw.js] showNotification failed:", showErr);
    }
  };

  event.waitUntil(handlePush());
});

// 3. Import Firebase SDK
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js");

// Config Firebase dibawa di query string URL pendaftaran (lihat FIREBASE_MESSAGING_SW_URL di
// lib/firebase/config.ts), jadi satu file ini dipakai staging maupun production tanpa nilai hardcode.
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

if (hasFirebaseConfig && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// Tanpa config, push tetap tampil lewat listener "push" di atas; hanya handler cadangan SDK yang dilewati.
const messaging = hasFirebaseConfig ? firebase.messaging() : null;

// Pastikan Service Worker baru langsung aktif
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim());
});

// Handler cadangan FCM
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
