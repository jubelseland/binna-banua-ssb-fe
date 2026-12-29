/**
 * Kapan login boleh diulang dengan actor lain. Sengaja tanpa import agar bisa diuji dengan `npm run test:auth`.
 *
 * Backend hanya menolak login karena actor bila `active_actor` dikirim tapi tidak dimiliki user
 * (422 `INVALID_ACTOR_CONTEXT`). Sandi salah, tanpa akses PWA, akun nonaktif, dan throttle tidak
 * bergantung pada actor, jadi mengulang hanya menghabiskan jatah 5 percobaan/menit.
 */

const STAFF_ACTOR_FALLBACK: Record<string, string> = {
  coach: "employee",
  employee: "coach",
};

/** Actor cadangan untuk percobaan kedua, atau null kalau login tidak perlu diulang. */
export function fallbackLoginActor(error: unknown, requestedActor: string | undefined): string | null {
  if (!requestedActor || !error || typeof error !== "object") return null;

  const errorCode = (error as { data?: { error_code?: unknown } | null }).data?.error_code;
  if (errorCode !== "INVALID_ACTOR_CONTEXT") return null;

  return STAFF_ACTOR_FALLBACK[requestedActor] ?? null;
}
