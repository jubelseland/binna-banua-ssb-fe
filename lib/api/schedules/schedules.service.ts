import { fetchApi } from "@/lib/api/core/api";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { tokenStore } from "@/lib/auth/token";
import { getApiBaseUrl } from "@/lib/auth/config";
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
    const empSearch = new URLSearchParams();
    if (params?.age_class_id) empSearch.append("age_class_id", String(params.age_class_id));
    if (params?.squad_id) empSearch.append("squad_id", String(params.squad_id));

    // Sertakan parameter tambahan jika ada
    Object.entries(params || {}).forEach(([k, v]) => {
      if (k !== "age_class_id" && k !== "squad_id" && v !== undefined && v !== null && v !== "") {
        empSearch.append(k, String(v));
      }
    });

    const empQuery = empSearch.toString() ? `?${empSearch.toString()}` : "";

    // 1. Primary endpoint: GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions?age_class_id={{ageClassId}}&squad_id={{squadId}}
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions${empQuery}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions${empQuery}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        // Fallback ke coach sessions jika endpoint employee gagal
      }
    }

    // 2. Fallback jika endpoint employee tidak tersedia (404/405)
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/sessions${empQuery}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/sessions${empQuery}`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        throw err;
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
   * Membuka absensi sesi latihan dan mengaktifkan presensi siswa
   * Contract resmi: POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/open
   * Header: X-Active-Actor: employee
   */
  openAttendance: async (sessionId: string) => {
    return await schedulesService.openSession(sessionId);
  },

  openSession: async (sessionId: string) => {
    try {
      // 1. Primary: POST /api/v1/pwa/employee/sessions/:sessionId/attendance/open
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance/open`, {
        method: "POST",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        // 2. Fallback prefix: POST /pwa/employee/sessions/:sessionId/attendance/open
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/attendance/open`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        // 3. Fallback route coach: POST /api/v1/pwa/coach/sessions/:sessionId/attendance/open
        return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/attendance/open`, {
          method: "POST",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    }
  },

  /**
   * Menutup sesi presensi siswa (/sessions/:id/attendance/close).
   * Contract resmi: POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/:sessionId/attendance/close
   */
  closeAttendance: async (sessionId: string) => {
    return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/attendance/close`, {
      method: "POST",
      headers: { "X-Active-Actor": "coach" },
      requireAuth: true,
    });
  },

  /**
   * Menyelesaikan sesi latihan secara penuh
   * Contract resmi: POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/complete
   */
  completeSession: async (sessionId: string) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/complete`, {
        method: "POST",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/complete`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/complete`, {
          method: "POST",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    }
  },

  /**
   * Membatalkan sesi latihan
   * Contract resmi: POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/cancel
   */
  cancelSession: async (sessionId: string, reason?: string) => {
    const body = JSON.stringify({ reason: reason || "Sesi latihan dibatalkan" });
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/cancel`, {
        method: "POST",
        headers: { "X-Active-Actor": "employee" },
        body,
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/cancel`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          body,
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengatur ulang (reschedule) waktu sesi latihan
   * Contract resmi: PATCH/POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/reschedule
   */
  rescheduleSession: async (
    sessionId: string | number,
    payload: { date: string; start_time: string; end_time: string; reason?: string }
  ) => {
    const body = JSON.stringify(payload);
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/reschedule`, {
        method: "PATCH",
        headers: { "X-Active-Actor": "employee" },
        body,
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      if (err?.status === 405) {
        try {
          return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/reschedule`, {
            method: "POST",
            headers: { "X-Active-Actor": "employee" },
            body,
            requireAuth: true,
          });
        } catch (postErr: any) {
          if (postErr?.status && postErr.status !== 404 && postErr.status !== 405) {
            throw postErr;
          }
        }
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/reschedule`, {
          method: "PATCH",
          headers: { "X-Active-Actor": "employee" },
          body,
          requireAuth: true,
        });
      } catch (fbErr: any) {
        if (fbErr?.status === 405) {
          return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/reschedule`, {
            method: "POST",
            headers: { "X-Active-Actor": "employee" },
            body,
            requireAuth: true,
          });
        }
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
   * Mengambil gambar & payload QR presensi siswa serta kode sesi absensi dari backend.
   * Contract resmi: GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/:sessionId/attendance/qr
   * Header: X-Active-Actor: employee
   */
  getAttendanceQr: async (sessionId: string | number) => {
    try {
      // 1. Primary: GET /api/v1/pwa/employee/sessions/:sessionId/attendance/qr
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance/qr`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        // 2. Fallback prefix: GET /pwa/employee/sessions/:sessionId/attendance/qr
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/attendance/qr`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        // 3. Fallback route coach: GET /api/v1/pwa/coach/sessions/:sessionId/attendance/qr
        return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/attendance/qr`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    }
  },

  /**
   * Mengunduh gambar QR code presensi sesi latihan dari backend.
   * Contract resmi: GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/:sessionId/attendance/qr/download
   */
  downloadAttendanceQr: async (
    sessionId: string | number
  ): Promise<Blob | { url?: string; download_url?: string; qr_image?: string } | null> => {
    const baseUrl = getApiBaseUrl();
    const token = tokenStore.get();
    const primaryUrl = `${baseUrl}/api/v1/pwa/employee/sessions/${sessionId}/attendance/qr/download`;

    const headers: Record<string, string> = {
      "X-Active-Actor": "employee",
      Accept: "image/*, application/json, application/octet-stream, */*",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    let response = await fetch(primaryUrl, {
      method: "GET",
      headers,
    });

    if (!response.ok && (response.status === 404 || response.status === 405)) {
      const fallbackUrlNoPrefix = `${baseUrl}/pwa/employee/sessions/${sessionId}/attendance/qr/download`;
      response = await fetch(fallbackUrlNoPrefix, {
        method: "GET",
        headers,
      });
    }

    if (!response.ok && (response.status === 404 || response.status === 405)) {
      const fallbackUrl = `${baseUrl}/api/v1/pwa/coach/sessions/${sessionId}/attendance/qr/download`;
      headers["X-Active-Actor"] = "coach";
      response = await fetch(fallbackUrl, {
        method: "GET",
        headers,
      });
    }

    if (!response.ok) {
      let errMsg = `Gagal mengunduh QR Code (HTTP ${response.status})`;
      try {
        const errJson = await response.json();
        errMsg = errJson.message || errMsg;
      } catch {
        // ignore
      }
      throw new Error(errMsg);
    }

    const contentType = response.headers.get("Content-Type") || "";
    if (contentType.includes("application/json")) {
      return await response.json();
    }

    return await response.blob();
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

