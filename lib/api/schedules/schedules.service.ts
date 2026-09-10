import { fetchApi } from "@/lib/api/core/api";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { tokenStore } from "@/lib/auth/token";
import { getApiBaseUrl } from "@/lib/auth/config";
import { type GetSchedulesParams, type ScheduleResponse } from "./schedules.schemas";

function getApiPrefix() {
  const user = usePwaUserStore.getState().user;
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "admin" || user?.role === "employee"));

  return isEmployee ? "/api/v1/pwa/employee" : "/api/v1/pwa/coach";
}

function getSessionActor() {
  return getApiPrefix().includes("/employee") ? "employee" : "coach";
}

function sessionEndpoint(sessionId: string | number, suffix = "", fallback = false) {
  const prefix = getApiPrefix();
  const apiRoot = fallback ? prefix.replace("/api/v1", "") : prefix;
  return `${apiRoot}/sessions/${sessionId}${suffix}`;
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
    const apiPrefix = getApiPrefix();
    const actor = getSessionActor();
    const primaryPath = `${apiPrefix}/sessions${empQuery}`;
    const fallbackPath = `${apiPrefix.replace("/api/v1", "")}/sessions${empQuery}`;

    // Keep the request in the active actor context. Coach accounts cannot use
    // the employee endpoint even when both roles exist on the same user.
    try {
      return await fetchApi<any>(primaryPath, {
        method: "GET",
        headers: { "X-Active-Actor": actor },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(fallbackPath, {
          method: "GET",
          headers: { "X-Active-Actor": actor },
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
      return await fetchApi<any>(sessionEndpoint(sessionId), {
        method: "GET",
        headers: { "X-Active-Actor": getSessionActor() },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(sessionEndpoint(sessionId, "", true), {
          method: "GET",
          headers: { "X-Active-Actor": getSessionActor() },
          requireAuth: true,
        });
      } catch {
        throw err;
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
      return await fetchApi<any>(sessionEndpoint(sessionId, "/attendance/open"), {
        method: "POST",
        headers: { "X-Active-Actor": getSessionActor() },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(sessionEndpoint(sessionId, "/attendance/open", true), {
          method: "POST",
          headers: { "X-Active-Actor": getSessionActor() },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Menutup sesi presensi siswa (/sessions/:id/attendance/close).
   * Contract resmi: POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/:sessionId/attendance/close
   */
  closeAttendance: async (sessionId: string) => {
    return await fetchApi<any>(sessionEndpoint(sessionId, "/attendance/close"), {
      method: "POST",
      headers: { "X-Active-Actor": getSessionActor() },
      requireAuth: true,
    });
  },

  /**
   * Menyelesaikan sesi latihan secara penuh
   * Contract resmi: POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/complete
   */
  completeSession: async (sessionId: string) => {
    try {
      return await fetchApi<any>(sessionEndpoint(sessionId, "/complete"), {
        method: "POST",
        headers: { "X-Active-Actor": getSessionActor() },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(sessionEndpoint(sessionId, "/complete", true), {
          method: "POST",
          headers: { "X-Active-Actor": getSessionActor() },
          requireAuth: true,
        });
      } catch {
        throw err;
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
      return await fetchApi<any>(sessionEndpoint(sessionId, "/cancel"), {
        method: "POST",
        headers: { "X-Active-Actor": getSessionActor() },
        body,
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(sessionEndpoint(sessionId, "/cancel", true), {
          method: "POST",
          headers: { "X-Active-Actor": getSessionActor() },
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
      return await fetchApi<any>(sessionEndpoint(sessionId, "/attendance/qr"), {
        method: "GET",
        headers: { "X-Active-Actor": getSessionActor() },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(sessionEndpoint(sessionId, "/attendance/qr", true), {
          method: "GET",
          headers: { "X-Active-Actor": getSessionActor() },
          requireAuth: true,
        });
      } catch {
        throw err;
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
    const actor = getSessionActor();
    const prefix = getApiPrefix();
    const primaryUrl = `${baseUrl}${prefix}/sessions/${sessionId}/attendance/qr/download`;
    const fallbackUrl = `${baseUrl}${prefix.replace("/api/v1", "")}/sessions/${sessionId}/attendance/qr/download`;

    const headers: Record<string, string> = {
      "X-Active-Actor": actor,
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

