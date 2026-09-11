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
   * Mengunggah foto profil pelatih (/api/v1/pwa/coach/me/photo).
   * Method: POST
   * Body: FormData dengan key 'photo'
   */
  uploadPhoto: async (file: File | FormData) => {
    let body: FormData;
    if (file instanceof FormData) {
      body = file;
    } else {
      body = new FormData();
      body.append("photo", file);
    }

    try {
      return await fetchApi<any>("/api/v1/pwa/coach/me/photo", {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>("/api/v1/coach/me/photo", {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>("/pwa/coach/me/photo", {
            method: "POST",
            body,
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
      return await fetchApi<any>(`/api/pwa/coach/sessions/${sessionId}/attendance`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
        sameOrigin: true,
      });
    } catch (err: any) {
      try {
        return null;
      } catch {
        return null;
      }
    }
  },

  /**
   * Memperbarui status absensi satu siswa pada sesi latihan.
   * PATCH {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/:sessionId/attendance/:studentId
   */
  updateSessionStudentAttendance: async (
    sessionId: string,
    studentId: string,
    status: string | null,
  ) => {
    const indonesianStatus: Record<string, string> = {
      present: "hadir",
      sick: "sakit",
      permit: "izin",
      absent: "alpa",
    };
    const statuses = [status, status ? indonesianStatus[status] || status : null];
    let lastError: unknown;

    for (const nextStatus of [...new Set(statuses)]) {
      try {
        return await fetchApi<any>(`/api/pwa/coach/sessions/${sessionId}/attendance/${studentId}`, {
          method: "PATCH",
          body: JSON.stringify({
            status: nextStatus,
            attendance_status: nextStatus,
            student_id: studentId,
          }),
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
          sameOrigin: true,
        });
      } catch (error) {
        lastError = error;
        if ((error as { status?: number })?.status !== 422) throw error;
      }
    }

    throw lastError instanceof Error ? lastError : new Error("Gagal memperbarui absensi siswa.");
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

  /**
   * Mengambil daftar pengajuan izin siswa untuk pelatih
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/student-leaves
   */
  getStudentLeaves: async (params?: Record<string, any>) => {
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
      return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/student-leaves${query}`, {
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
   * Mengambil detail satu pengajuan izin siswa
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/student-leaves/:id
   */
  getStudentLeaveDetail: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves/${id}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/student-leaves/${id}`, {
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
   * Menyetujui pengajuan izin siswa
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/student-leaves/:id/approve
   */
  approveStudentLeave: async (id: string | number, notes?: string) => {
    const body = notes ? JSON.stringify({ notes, reason: notes }) : JSON.stringify({});
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves/${id}/approve`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/student-leaves/${id}/approve`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ status: "approved", notes }),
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
   * Menolak pengajuan izin siswa
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/student-leaves/:id/reject
   */
  rejectStudentLeave: async (id: string | number, reason?: string) => {
    const text = reason || "Ditolak oleh Pelatih";
    const payload = JSON.stringify({
      reason: text,
      notes: text,
      rejection_reason: text,
    });
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves/${id}/reject`, {
        method: "POST",
        body: payload,
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/student-leaves/${id}/reject`, {
          method: "POST",
          body: payload,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ status: "rejected", reason: text, notes: text }),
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
   * Mengambil daftar laporan cedera siswa untuk pelatih
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries
   */
  getInjuries: async (params?: Record<string, any>) => {
    const query = params ? `?${new URLSearchParams(params).toString()}` : "";
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/injuries${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/injuries${query}`, {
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
   * Mengambil detail laporan cedera siswa untuk pelatih
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id
   */
  getInjuryDetail: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}`, {
        method: "GET",
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/injuries/${id}`, {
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
   * Menyetujui laporan cedera siswa untuk pelatih
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id/approve
   */
  approveInjury: async (id: string | number, note?: string) => {
    const text = note || "Disetujui oleh Pelatih";
    const body = JSON.stringify({ note: text, notes: text, reason: text });
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/approve`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/injuries/${id}/approve`, {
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

  /**
   * Menolak laporan cedera siswa untuk pelatih
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id/reject
   */
  rejectInjury: async (id: string | number, reason?: string) => {
    const text = reason || "Ditolak oleh Pelatih";
    const body = JSON.stringify({ reason: text, note: text, notes: text });
    try {
      return await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/reject`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "coach" },
        requireAuth: true,
      });
    } catch (err: any) {
      try {
        return await fetchApi<any>(`/pwa/coach/injuries/${id}/reject`, {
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
