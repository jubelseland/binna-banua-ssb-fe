/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "@/lib/api/core/api";

export const coachService = {
  /**
   * Mengambil profil lengkap pelatih (pwa/coach/me).
   */
  getProfile: async () => {
    try {
      return await fetchApi<any>("/pwa/coach/me", {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/api/v1/pwa/coach/me", {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Memperbarui profil pelatih (pwa/coach/me).
   */
  updateProfile: async (data: Record<string, any>) => {
    try {
      return await fetchApi<any>("/pwa/coach/me", {
        method: "PATCH",
        body: JSON.stringify(data),
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/api/v1/pwa/coach/me", {
          method: "PATCH",
          body: JSON.stringify(data),
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>("/pwa/coach/me", {
            method: "PUT",
            body: JSON.stringify(data),
            requireAuth: true,
          });
        } catch {
          throw err;
        }
      }
    }
  },
};
