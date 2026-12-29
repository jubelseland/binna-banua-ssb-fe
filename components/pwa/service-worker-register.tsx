"use client";

import { useEffect } from "react";
import { registerAppServiceWorker } from "@/lib/pwa/service-worker";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname.endsWith(".local");

    if (process.env.NODE_ENV === "development" || isLocalhost) {
      // Di lokal cache offline dimatikan. Worker yang sama juga menangani push, jadi worker dibiarkan
      // bila notifikasi sudah diizinkan (PushNotificationSync yang mendaftarkannya).
      if ("Notification" in window && Notification.permission === "granted") return;

      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister();
        }
      });
      return;
    }

    registerAppServiceWorker()
      .then((registration) => {
        console.log("Service Worker registered:", registration.scope);
      })
      .catch((error) => {
        console.error("Service Worker registration failed:", error);
      });
  }, []);

  return null;
}
