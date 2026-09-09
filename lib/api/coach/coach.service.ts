/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "@/lib/api/core/api";

export const coachService = {
  /**
   * Mengambil profil lengkap pelatih (/api/v1/pwa/coach/me).
   */
  getProfile: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/coach/me", {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/api/v1/coach/me", {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>("/pwa/coach/me", {
            method: "GET",
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          throw err;
        }
      }
    }
  },

  /**
   * Memperbarui profil pelatih (/api/v1/pwa/coach/me).
   */
  updateProfile: async (data: Record<string, any> | FormData) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const body = isFormData ? data : JSON.stringify(data);

    try {
      return await fetchApi<any>("/api/v1/pwa/coach/me", {
        method: "PATCH",
        body,
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/api/v1/pwa/coach/me", {
          method: "PUT",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>("/api/v1/coach/me", {
            method: "PATCH",
            body,
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          try {
            return await fetchApi<any>("/pwa/coach/me", {
              method: "PATCH",
              body,
              headers: { "X-Active-Actor": "coach" },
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
   * Mengambil daftar skuad yang ditugaskan ke pelatih (/api/v1/pwa/coach/squads).
   */
  getSquads: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/coach/squads", {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/pwa/coach/squads", {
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
   * Mengambil detail skuad (/api/v1/pwa/coach/squads/:id).
   */
  getSquadDetail: async (squadId: string) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/squads/${squadId}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/squads/${squadId}`, {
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
   * Mengambil daftar siswa/pemain dalam skuad pelatih (/api/v1/pwa/coach/squads/:id/students).
   */
  getSquadStudents: async (squadId: string) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/squads/${squadId}/students`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/squads/${squadId}/students`, {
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
   * Mengambil daftar sesi jadwal latihan pelatih (/api/v1/pwa/coach/sessions).
   */
  getSessions: async (params?: Record<string, any>) => {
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
        throw err;
      }
    }
  },

  /**
   * Mengambil detail satu sesi latihan pelatih (/api/v1/pwa/coach/sessions/:sessionId).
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
        throw err;
      }
    }
  },

  /**
   * Mengambil presensi sesi latihan pelatih (/api/v1/pwa/coach/sessions/:sessionId/attendance).
   */
  getSessionAttendance: async (sessionId: string) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/attendance`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/sessions/${sessionId}/attendance`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        return null;
      }
    }
  },

  /**
   * Mengambil riwayat / daftar presensi pelatih (/api/v1/pwa/coach/attendance).
   */
  getAttendanceHistory: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/coach/attendance", {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch {
      try {
        return await fetchApi<any>("/pwa/coach/attendance", {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        return [];
      }
    }
  },

  /**
   * Absensi / Check-in Pelatih pada sesi latihan
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/{{sessionId}}/check-in
   */
  checkInSession: async (sessionId: string, data?: Record<string, any> | FormData) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const body = isFormData ? data : (data ? JSON.stringify(data) : JSON.stringify({}));

    return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/check-in`, {
      method: "POST",
      body,
      headers: { "X-Active-Actor": "coach" },
      requireAuth: true,
    });
  },

  /**
   * Absensi / Check-out Pelatih pada sesi latihan
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/{{sessionId}}/check-out
   */
  checkOutSession: async (sessionId: string, data?: Record<string, any> | FormData) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const body = isFormData ? data : (data ? JSON.stringify(data) : JSON.stringify({}));

    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/sessions/${sessionId}/check-out`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/sessions/${sessionId}/check-out`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },
};
