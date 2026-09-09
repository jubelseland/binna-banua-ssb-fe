import { fetchApi } from "@/lib/api/core/api";
import { type GetSchedulesParams, type ScheduleResponse } from "./schedules.schemas";

export const schedulesService = {
  /**
   * Mengambil daftar sesi / jadwal pelatih dari server (/pwa/coach/sessions).
   * Mendukung filter seperti rentang tanggal (date_from, date_to), sort, batch_id, scope, dll.
   */
  getCoachSessions: async (params?: GetSchedulesParams | Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") {
          search.append(k, String(v));
        }
      });
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }

    // Prioritas 1: /pwa/coach/sessions
    try {
      return await fetchApi<any>(`/pwa/coach/sessions${query}`, {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      // Prioritas 2: /api/v1/pwa/coach/sessions
      try {
        return await fetchApi<any>(`/api/v1/pwa/coach/sessions${query}`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        // Prioritas 3: /api/pwa/coach/sessions
        try {
          return await fetchApi<any>(`/api/pwa/coach/sessions${query}`, {
            method: "GET",
            requireAuth: true,
          });
        } catch {
          // Fallback legacy: /api/v1/schedules
          try {
            return await fetchApi<ScheduleResponse>(`/api/v1/schedules${query}`, {
              method: "GET",
              requireAuth: true,
            });
          } catch {
            throw err;
          }
        }
      }
    }
  },

  /**
   * Membuka sesi latihan dan mengaktifkan presensi siswa (/pwa/coach/sessions/:id/open).
   */
  openSession: async (sessionId: string) => {
    try {
      return await fetchApi<any>(`/pwa/coach/sessions/${sessionId}/open`, {
        method: "POST",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/open`, {
          method: "POST",
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/pwa/coach/sessions/${sessionId}/start`, {
            method: "POST",
            requireAuth: true,
          });
        } catch {
          try {
            return await fetchApi<any>(`/api/v1/schedules/${sessionId}/open`, {
              method: "POST",
              requireAuth: true,
            });
          } catch {
            throw err;
          }
        }
      }
    }
  },

  /**
   * Menyelesaikan dan menutup sesi latihan (/pwa/coach/sessions/:id/close).
   */
  closeSession: async (sessionId: string) => {
    try {
      return await fetchApi<any>(`/pwa/coach/sessions/${sessionId}/close`, {
        method: "POST",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/close`, {
          method: "POST",
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/pwa/coach/sessions/${sessionId}/finish`, {
            method: "POST",
            requireAuth: true,
          });
        } catch {
          try {
            return await fetchApi<any>(`/api/v1/schedules/${sessionId}/close`, {
              method: "POST",
              requireAuth: true,
            });
          } catch {
            throw err;
          }
        }
      }
    }
  },

  /**
   * Alias kompatibilitas mundur untuk getCoachSessions.
   */
  getSchedules: async (params?: GetSchedulesParams | Record<string, any>) => {
    return schedulesService.getCoachSessions(params);
  },
};
