import { fetchApi } from "@/lib/api/core/api";
import { type StudentProfileResponse } from "./students.schemas";

export const studentsService = {
  /**
   * Mengambil profil lengkap siswa yang sedang login (/api/v1/pwa/student/me).
   */
  getStudentProfile: async () => {
    try {
      return await fetchApi<StudentProfileResponse>("/api/v1/pwa/student/me", {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<StudentProfileResponse>("/pwa/student/me", {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<StudentProfileResponse>("/api/v1/student/me", {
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
   * Memperbarui biodata profil siswa yang sedang login (/api/v1/pwa/student/me).
   */
  updateStudentProfile: async (data: Record<string, any>) => {
    try {
      return await fetchApi<StudentProfileResponse>("/api/v1/pwa/student/me", {
        method: "PATCH",
        body: JSON.stringify(data),
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<StudentProfileResponse>("/api/v1/pwa/student/me", {
          method: "PUT",
          body: JSON.stringify(data),
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengambil sesi latihan siswa (/pwa/student/sessions).
   */
  getStudentSessions: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) search.append(k, String(v));
      });
      query = `?${search.toString()}`;
    }

    // Endpoint resmi backend: /api/v1/pwa/student/sessions
    try {
      return await fetchApi<any>(`/api/v1/pwa/student/sessions${query}`, {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/student/sessions${query}`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/pwa/student/sessions${query}`, {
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
   * Mengambil detail sesi latihan siswa spesifik (/api/v1/pwa/student/sessions/:id).
   */
  getStudentSessionDetail: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/student/sessions/${id}`, {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/student/sessions/${id}`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengambil daftar data wali/orang tua siswa (/api/v1/pwa/student/guardians).
   */
  getStudentGuardians: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/student/guardians", {
        method: "GET",
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/pwa/student/guardians", {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Memperbarui data wali/orang tua siswa (/api/v1/pwa/student/guardians/:id).
   */
  updateStudentGuardian: async (
    guardianId: string | number,
    data: {
      occupation?: string;
      address?: string;
      name?: string;
      phone?: string;
      email?: string;
      relation?: string;
    }
  ) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/student/guardians/${guardianId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/student/guardians/${guardianId}`, {
          method: "PATCH",
          body: JSON.stringify(data),
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengunggah foto profil siswa (/api/v1/pwa/student/me/photo).
   */
  updateStudentPhoto: async (file: File) => {
    const formData = new FormData();
    formData.append("photo", file);

    try {
      return await fetchApi<any>("/api/v1/pwa/student/me/photo", {
        method: "POST",
        body: formData,
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/pwa/student/me/photo", {
          method: "POST",
          body: formData,
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Scan QR code absensi siswa (/pwa/student/attendance/scan).
   */
  scanAttendanceQr: async (qrTokenOrPayload: string | Record<string, any>) => {
    let payload: Record<string, any> = {};
    if (typeof qrTokenOrPayload === "string") {
      const clean = qrTokenOrPayload.trim();
      payload = {
        qr_token: clean,
        token: clean,
        code: clean,
        qr_code: clean,
      };
    } else if (typeof qrTokenOrPayload === "object" && qrTokenOrPayload !== null) {
      const token =
        qrTokenOrPayload.qr_token ||
        qrTokenOrPayload.token ||
        qrTokenOrPayload.code ||
        qrTokenOrPayload.qr_code ||
        "";
      payload = {
        ...qrTokenOrPayload,
        qr_token: token,
        token: token,
        code: token,
        qr_code: token,
      };
    }

    try {
      return await fetchApi<any>("/pwa/student/attendance/scan", {
        method: "POST",
        body: JSON.stringify(payload),
        requireAuth: true,
      });
    } catch (err: any) {
      // Jika error adalah 400, 422, atau 403, lempar langsung pesan valid dari API backend
      if (err?.status === 400 || err?.status === 422 || err?.status === 403) {
        throw err;
      }
      try {
        return await fetchApi<any>("/api/v1/pwa/student/attendance/scan", {
          method: "POST",
          body: JSON.stringify(payload),
          requireAuth: true,
        });
      } catch (fallbackErr: any) {
        throw fallbackErr?.message ? fallbackErr : err;
      }
    }
  },
};

