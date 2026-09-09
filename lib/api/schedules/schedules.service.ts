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
   * Membuka sesi latihan dan mengaktifkan presensi siswa
   * Contract resmi: POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/:sessionId/attendance/open
   * Header: X-Active-Actor: coach
   */
  openSession: async (sessionId: string) => {
    return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/attendance/open`, {
      method: "POST",
      headers: { "X-Active-Actor": "coach" },
      requireAuth: true,
    });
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
   * Menyelesaikan sesi latihan secara penuh (/sessions/:id/complete).
   * Contract resmi: POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/:sessionId/complete
   */
  completeSession: async (sessionId: string) => {
    return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/complete`, {
      method: "POST",
      headers: { "X-Active-Actor": "coach" },
      requireAuth: true,
    });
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
   * Contract resmi: GET {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/:sessionId/attendance/qr
   */
  getAttendanceQr: async (sessionId: string) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/attendance/qr`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      const primaryPrefix = getApiPrefix();
      if (primaryPrefix.includes("employee")) {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance/qr`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
      throw err;
    }
  },

  /**
   * Mengunduh gambar QR code presensi sesi latihan dari backend.
   * Contract resmi: GET {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/:sessionId/attendance/qr/download
   */
  downloadAttendanceQr: async (
    sessionId: string
  ): Promise<Blob | { url?: string; download_url?: string; qr_image?: string } | null> => {
    const baseUrl = getApiBaseUrl();
    const token = tokenStore.get();
    const url = `${baseUrl}/api/v1/pwa/coach/sessions/${sessionId}/attendance/qr/download`;

    const headers: Record<string, string> = {
      "X-Active-Actor": "coach",
      Accept: "image/*, application/json, application/octet-stream, */*",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method: "GET",
      headers,
    });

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

