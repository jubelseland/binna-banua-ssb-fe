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
};
