import { firebaseConfig } from "@/lib/firebase/config";

/**
 * URL service worker tunggal aplikasi (public/sw.js): cache offline sekaligus push notification.
 * Config Firebase build ini ikut di query string supaya worker memakai project yang sama
 * (staging atau production) tanpa nilai hardcode.
 *
 * Semua pendaftaran wajib memakai URL ini. Satu scope hanya dipegang satu worker, dan URL yang
 * berbeda membuat browser mengganti worker yang sedang aktif.
 */
export const APP_SERVICE_WORKER_URL = `/sw.js?${new URLSearchParams({
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
}).toString()}`;

/** Mendaftarkan (atau memperbarui) service worker aplikasi di scope root. */
export function registerAppServiceWorker(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register(APP_SERVICE_WORKER_URL, { scope: "/" });
}
