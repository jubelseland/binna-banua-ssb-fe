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
   * Mengambil daftar sesi / jadwal dari server (/api/v1/pwa/coach/sessions).
   * Contract resmi: GET /api/v1/pwa/coach/sessions
   * Header: X-Active-Actor: coach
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

    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/sessions${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/sessions${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/pwa/employee/sessions${query}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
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
   * Mengambil detail sesi latihan (/api/v1/pwa/coach/sessions/:sessionId).
   * Contract resmi Bruno: GET /api/v1/pwa/coach/sessions/:sessionId
   * Header: X-Active-Actor: coach
   */
  getSessionDetail: async (sessionId: string) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/sessions/${sessionId}`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          throw err;
        }
      }
    }
  },

  /**
   * Membuka sesi latihan dan mengaktifkan presensi siswa (/sessions/:id/attendance/open).
   * Contract resmi Bruno: POST /api/v1/pwa/coach/sessions/:sessionId/attendance/open
   * Header: X-Active-Actor: coach (atau employee)
   */
  openSession: async (sessionId: string) => {
    const primaryPrefix = getApiPrefix();
    const actor = primaryPrefix.includes("employee") ? "employee" : "coach";
    const fallbackPrefix = actor === "employee" ? "/api/v1/pwa/coach" : "/api/v1/pwa/employee";
    const fallbackActor = actor === "employee" ? "coach" : "employee";

    try {
      return await fetchApi<any>(`${primaryPrefix}/sessions/${sessionId}/attendance/open`, {
        method: "POST",
        headers: { "X-Active-Actor": actor },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`${fallbackPrefix}/sessions/${sessionId}/attendance/open`, {
          method: "POST",
          headers: { "X-Active-Actor": fallbackActor },
          requireAuth: true,
        });
      } catch {
        // Fallback backward compatible jika ada legacy route
        try {
          return await fetchApi<any>(`${primaryPrefix}/sessions/${sessionId}/open`, {
            method: "POST",
            headers: { "X-Active-Actor": actor },
            requireAuth: true,
          });
        } catch {
          throw err;
        }
      }
    }
  },

  /**
   * Menutup sesi presensi siswa (/sessions/:id/attendance/close).
   * Contract resmi Bruno: POST /api/v1/pwa/coach/sessions/:sessionId/attendance/close
   */
  closeAttendance: async (sessionId: string) => {
    const primaryPrefix = getApiPrefix();
    const actor = primaryPrefix.includes("employee") ? "employee" : "coach";
    const fallbackPrefix = actor === "employee" ? "/api/v1/pwa/coach" : "/api/v1/pwa/employee";
    const fallbackActor = actor === "employee" ? "coach" : "employee";

    try {
      return await fetchApi<any>(`${primaryPrefix}/sessions/${sessionId}/attendance/close`, {
        method: "POST",
        headers: { "X-Active-Actor": actor },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`${fallbackPrefix}/sessions/${sessionId}/attendance/close`, {
          method: "POST",
          headers: { "X-Active-Actor": fallbackActor },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Menyelesaikan sesi latihan secara penuh (/sessions/:id/complete).
   * Contract resmi Bruno: POST /api/v1/pwa/coach/sessions/:sessionId/complete
   */
  completeSession: async (sessionId: string) => {
    const primaryPrefix = getApiPrefix();
    const actor = primaryPrefix.includes("employee") ? "employee" : "coach";
    const fallbackPrefix = actor === "employee" ? "/api/v1/pwa/coach" : "/api/v1/pwa/employee";
    const fallbackActor = actor === "employee" ? "coach" : "employee";

    try {
      return await fetchApi<any>(`${primaryPrefix}/sessions/${sessionId}/complete`, {
        method: "POST",
        headers: { "X-Active-Actor": actor },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`${fallbackPrefix}/sessions/${sessionId}/complete`, {
          method: "POST",
          headers: { "X-Active-Actor": fallbackActor },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Menyelesaikan dan menutup sesi latihan (alias kompatibilitas mundur)
   */
  closeSession: async (sessionId: string) => {
    try {
      return await schedulesService.completeSession(sessionId);
    } catch {
      return await schedulesService.closeAttendance(sessionId);
    }
  },

  /**
   * Mengambil gambar & payload QR presensi siswa dari backend.
   * Contract resmi Bruno: GET /api/v1/pwa/coach/sessions/:sessionId/attendance/qr
   */
  getAttendanceQr: async (sessionId: string) => {
    const primaryPrefix = getApiPrefix();
    const actor = primaryPrefix.includes("employee") ? "employee" : "coach";
    const fallbackPrefix = actor === "employee" ? "/api/v1/pwa/coach" : "/api/v1/pwa/employee";
    const fallbackActor = actor === "employee" ? "coach" : "employee";

    try {
      return await fetchApi<any>(`${primaryPrefix}/sessions/${sessionId}/attendance/qr`, {
        method: "GET",
        headers: { "X-Active-Actor": actor },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`${fallbackPrefix}/sessions/${sessionId}/attendance/qr`, {
          method: "GET",
          headers: { "X-Active-Actor": fallbackActor },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Generate QR token untuk sesi latihan (alias kompatibilitas mundur)
   */
  generateQr: async (sessionId: string) => {
    return schedulesService.getAttendanceQr(sessionId);
  },

  /**
   * Alias kompatibilitas mundur untuk getCoachSessions.
   */
  getSchedules: async (params?: GetSchedulesParams | Record<string, any>) => {
    return schedulesService.getCoachSessions(params);
  },
};

