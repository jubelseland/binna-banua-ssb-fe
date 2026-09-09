import { fetchApi } from "@/lib/api/core/api";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { type GetSchedulesParams, type ScheduleResponse } from "./schedules.schemas";

function getApiPrefix() {
  const user = usePwaUserStore.getState().user;
  const isEmployee =
    user?.active_actor === "employee" ||
    user?.role === "admin" ||
    user?.role === "employee" ||
    Boolean(user?.profiles?.employee);

  return isEmployee ? "/api/v1/pwa/employee" : "/api/v1/pwa/coach";
}

export const schedulesService = {
  /**
   * Mengambil daftar sesi / jadwal dari server (/api/v1/pwa/coach/sessions atau /api/v1/pwa/employee/sessions).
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

    const primaryPrefix = getApiPrefix();
    const fallbackPrefix = primaryPrefix.includes("employee")
      ? "/api/v1/pwa/coach"
      : "/api/v1/pwa/employee";

    try {
      return await fetchApi<any>(`${primaryPrefix}/sessions${query}`, {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`${fallbackPrefix}/sessions${query}`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        // Fallback legacy endpoint jika ada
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
  },

  /**
   * Membuka sesi latihan dan mengaktifkan presensi siswa (/sessions/:id/open).
   */
  openSession: async (sessionId: string) => {
    const primaryPrefix = getApiPrefix();
    const fallbackPrefix = primaryPrefix.includes("employee")
      ? "/api/v1/pwa/coach"
      : "/api/v1/pwa/employee";

    try {
      return await fetchApi<any>(`${primaryPrefix}/sessions/${sessionId}/open`, {
        method: "POST",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`${fallbackPrefix}/sessions/${sessionId}/open`, {
          method: "POST",
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Menyelesaikan dan menutup sesi latihan (/sessions/:id/close).
   */
  closeSession: async (sessionId: string) => {
    const primaryPrefix = getApiPrefix();
    const fallbackPrefix = primaryPrefix.includes("employee")
      ? "/api/v1/pwa/coach"
      : "/api/v1/pwa/employee";

    try {
      return await fetchApi<any>(`${primaryPrefix}/sessions/${sessionId}/close`, {
        method: "POST",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`${fallbackPrefix}/sessions/${sessionId}/close`, {
          method: "POST",
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Generate QR token untuk sesi latihan
   */
  generateQr: async (sessionId: string) => {
    const primaryPrefix = getApiPrefix();
    const fallbackPrefix = primaryPrefix.includes("employee")
      ? "/api/v1/pwa/coach"
      : "/api/v1/pwa/employee";

    try {
      return await fetchApi<any>(`${primaryPrefix}/sessions/${sessionId}/generate-qr`, {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`${fallbackPrefix}/sessions/${sessionId}/generate-qr`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        throw err;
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

