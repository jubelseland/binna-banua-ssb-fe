/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "@/lib/api/core/api";
import { tokenStore } from "@/lib/auth/token";
import { getApiBaseUrl } from "@/lib/auth/config";

export interface CreateSessionPayload {
  title?: string;
  batch_id?: string | number;
  squad_id?: string | number;
  coach_id?: string | number;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  location?: string;
  field?: string;
  topic?: string;
  notes?: string;
}

export interface RescheduleSessionPayload {
  date: string; // YYYY-MM-DD
  start_time: string;
  end_time: string;
  reason?: string;
}

export interface EmployeeLeavePayload {
  start_date: string;
  end_date: string;
  reason: string;
  attachment?: File | string | null;
}

export interface UpdateEmployeeProfilePayload {
  full_name?: string;
  phone?: string;
  address?: string;
  birth_place?: string;
  gender?: string;
  religion?: string;
  [key: string]: any;
}

export const employeeService = {
  // ==================== 00 - PROFILE ====================
  /**
   * Mengambil profil lengkap employee/staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/me
   */
  getProfile: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/employee/me", {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>("/api/v1/employee/me", {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Memperbarui profil employee/staf
   * PATCH {{baseUrl}}{{apiBasePath}}/pwa/employee/me
   * Allowed methods on server: GET, HEAD, PATCH
   * Payload: { full_name, phone, address, birth_place, gender, religion }
   */
  updateProfile: async (data: UpdateEmployeeProfilePayload | Record<string, any> | FormData) => {
    const isFormData = typeof FormData !== "undefined" && data instanceof FormData;
    const body = isFormData ? data : JSON.stringify(data);

    try {
      // 1. Primary method: PATCH /api/v1/pwa/employee/me
      return await fetchApi<any>("/api/v1/pwa/employee/me", {
        method: "PATCH",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      // Jika error adalah validasi (422), unauthorized (401), forbidden (403), atau bad request (400),
      // JANGAN fallback karena route sudah valid dan server memberikan pesan error validasi spesifik!
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }

      // 2. Jika 405 Method Not Allowed pada PATCH, coba PUT
      if (err?.status === 405) {
        try {
          return await fetchApi<any>("/api/v1/pwa/employee/me", {
            method: "PUT",
            body,
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch (putErr: any) {
          if (putErr?.status && putErr.status !== 404 && putErr.status !== 405) {
            throw putErr;
          }
        }
      }

      // 3. Fallback jika 404
      try {
        return await fetchApi<any>("/api/v1/employee/me", {
          method: "PATCH",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengunggah foto profil employee/staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/me/photo
   */
  uploadPhoto: async (file: File | FormData) => {
    let body: FormData;
    if (file instanceof FormData) {
      body = file;
    } else {
      body = new FormData();
      body.append("photo", file);
    }

    return await fetchApi<any>("/api/v1/pwa/employee/me/photo", {
      method: "POST",
      body,
      headers: { "X-Active-Actor": "employee" },
      requireAuth: true,
    });
  },

  /**
   * Mengambil daftar sesi / jadwal latihan untuk pegawai / staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions?age_class_id={{ageClassId}}&squad_id={{squadId}}
   */
  getSessions: async (params?: Record<string, any>) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      if (params.age_class_id) search.append("age_class_id", String(params.age_class_id));
      if (params.squad_id) search.append("squad_id", String(params.squad_id));
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }

    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/employee/sessions${query}`, {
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

  getTodaySessions: async () => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/today`, {
      method: "GET",
      requireAuth: true,
    });
  },

  /**
   * Mengambil filter sesi latihan pegawai / staf berdasarkan kelompok usia dan regu
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/filters?age_class_id={{ageClassId}}&squad_id={{squadId}}
   */
  getFilteredSessions: async (params?: {
    age_class_id?: string | number;
    squad_id?: string | number;
    [key: string]: any;
  }) => {
    let query = "";
    if (params && Object.keys(params).length > 0) {
      const search = new URLSearchParams();
      if (params.age_class_id) search.append("age_class_id", String(params.age_class_id));
      if (params.squad_id) search.append("squad_id", String(params.squad_id));
      const qs = search.toString();
      if (qs) query = `?${qs}`;
    }

    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/filters${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/filters${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/pwa/employee/sessions/filter${query}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          try {
            return await fetchApi<any>(`/api/v1/employee/sessions/filters${query}`, {
              method: "GET",
              headers: { "X-Active-Actor": "employee" },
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
   * Mengambil daftar skuad / kelas untuk pegawai / staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads
   */
  getSquads: async (params?: Record<string, any>) => {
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
      return await fetchApi<any>(`/api/v1/pwa/employee/squads${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/squads${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/employee/squads${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  /**
   * Mengambil detail satu skuad untuk pegawai
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads/:id
   */
  getSquadDetail: async (squadId: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/squads/${squadId}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/squads/${squadId}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/employee/squads/${squadId}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  /**
   * Mengambil daftar siswa dalam skuad untuk pegawai
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/squads/:id/students
   */
  getSquadStudents: async (squadId: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/squads/${squadId}/students`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/squads/${squadId}/students`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/employee/squads/${squadId}/students`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          try {
            return await fetchApi<any>(`/api/v1/pwa/students?squad_id=${squadId}`, {
              method: "GET",
              headers: { "X-Active-Actor": "employee" },
              requireAuth: true,
            });
          } catch {
            return await fetchApi<any>(`/api/v1/pwa/employee/squads/${squadId}`, {
              method: "GET",
              headers: { "X-Active-Actor": "employee" },
              requireAuth: true,
            });
          }
        }
      }
    }
  },

  getSessionDetail: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}`, {
      method: "GET",
      requireAuth: true,
    });
  },

  createSession: async (payload: CreateSessionPayload) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  rescheduleSession: async (id: string | number, payload: RescheduleSessionPayload) => {
    const body = JSON.stringify(payload);
    try {
      // 1. Primary: PATCH /api/v1/pwa/employee/sessions/:id/reschedule
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/reschedule`, {
        method: "PATCH",
        headers: { "X-Active-Actor": "employee" },
        body,
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }

      // 2. Jika 405 Method Not Allowed pada PATCH, coba POST
      if (err?.status === 405) {
        try {
          return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/reschedule`, {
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

      // 3. Fallback jika 404 pada /api/v1 prefix
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${id}/reschedule`, {
          method: "PATCH",
          headers: { "X-Active-Actor": "employee" },
          body,
          requireAuth: true,
        });
      } catch (fbErr: any) {
        if (fbErr?.status === 405) {
          return await fetchApi<any>(`/pwa/employee/sessions/${id}/reschedule`, {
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

  cancelSession: async (id: string | number, reason?: string) => {
    const body = JSON.stringify({ reason: reason || "Sesi latihan dibatalkan" });
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/cancel`, {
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
        return await fetchApi<any>(`/pwa/employee/sessions/${id}/cancel`, {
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
   * Membuka absensi sesi latihan
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/open
   */
  openAttendance: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/attendance/open`, {
        method: "POST",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${id}/attendance/open`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/open`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  openSession: async (id: string | number) => {
    return await employeeService.openAttendance(id);
  },

  closeSession: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/close`, {
      method: "POST",
      requireAuth: true,
    });
  },

  /**
   * Mengambil gambar & payload QR presensi siswa serta kode sesi absensi
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/qr
   */
  getAttendanceQr: async (sessionId: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance/qr`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/attendance/qr`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    }
  },

  /**
   * Mengunduh gambar QR code presensi sesi latihan dari backend
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/qr/download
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
      const fallbackUrl = `${baseUrl}/pwa/employee/sessions/${sessionId}/attendance/qr/download`;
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
   * Menyelesaikan sesi latihan pegawai
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/complete
   */
  completeSession: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/complete`, {
        method: "POST",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${id}/complete`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/close`, {
          method: "POST",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  generateQr: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/generate-qr`, {
      method: "GET",
      requireAuth: true,
    });
  },

  // ==================== 02 - ATTENDANCE ====================
  /**
   * Check-in kehadiran pegawai / staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-in
   */
  checkInAttendance: async (payload: FormData | Record<string, any>) => {
    const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
    const body = isFormData ? payload : JSON.stringify(payload);

    try {
      return await fetchApi<any>("/api/v1/pwa/employee/attendance/check-in", {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>("/pwa/employee/attendance/check-in", {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>("/api/v1/employee/attendance/check-in", {
            method: "POST",
            body,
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
   * Check-out kehadiran pegawai / staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-out
   */
  checkOutAttendance: async (payload: FormData | Record<string, any>) => {
    const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
    const body = isFormData ? payload : JSON.stringify(payload);

    try {
      return await fetchApi<any>("/api/v1/pwa/employee/attendance/check-out", {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>("/pwa/employee/attendance/check-out", {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  /**
   * Mengambil data presensi hari ini untuk pegawai / staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/today
   */
  getTodayAttendance: async () => {
    try {
      return await fetchApi<any>("/api/v1/pwa/employee/attendance/today", {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>("/pwa/employee/attendance/today", {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>("/api/v1/employee/attendance/today", {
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
   * Mengambil riwayat / daftar presensi pegawai
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance
   */
  getAttendanceHistory: async (params?: Record<string, any>) => {
    let query = "";
    if (params) {
      const q = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) q.append(k, String(v));
      });
      const qs = q.toString();
      if (qs) query = `?${qs}`;
    }

    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/attendance${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/attendance${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/employee/attendance${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  /**
   * Mengambil data absensi sesi latihan employee/staf
   * GET /api/v1/employee/sessions/{{sessionId}}/attendance
   */
  getAttendance: async (sessionId: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/employee/sessions/${sessionId}/attendance`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/attendance`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  /**
   * Menyimpan / memperbarui status presensi satu siswa pada sesi latihan employee
   * POST/PATCH {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/{{studentId}}
   */
  updateStudentAttendance: async (
    sessionId: string | number,
    studentId: string | number,
    status: string | null | Record<string, any>
  ) => {
    const rawStatus = typeof status === "object" && status !== null ? (status.status || status.attendance_status) : status;
    const indonesianStatus: Record<string, string> = {
      present: "hadir",
      sick: "sakit",
      permit: "izin",
      absent: "alpa",
    };
    const statuses = [rawStatus, rawStatus ? indonesianStatus[rawStatus] || rawStatus : null];
    const uniqueStatuses = [...new Set(statuses.filter((s) => s !== undefined))];

    const methods = ["POST", "PATCH", "PUT"];
    const basePaths = [
      `/api/v1/pwa/employee/sessions/${sessionId}/attendance/${studentId}`,
      `/pwa/employee/sessions/${sessionId}/attendance/${studentId}`,
      `/api/v1/employee/sessions/${sessionId}/attendance/${studentId}`,
    ];

    let lastError: any;

    for (const nextStatus of uniqueStatuses) {
      const payloadObj = typeof status === "object" && status !== null ? status : {
        status: nextStatus,
        attendance_status: nextStatus,
        student_id: studentId,
      };
      const body = JSON.stringify(payloadObj);

      for (const path of basePaths) {
        for (const method of methods) {
          try {
            return await fetchApi<any>(path, {
              method,
              body,
              headers: { "X-Active-Actor": "employee" },
              requireAuth: true,
            });
          } catch (err: any) {
            lastError = err;
            if (err?.status && err.status !== 404 && err.status !== 405) {
              throw err;
            }
          }
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error("Gagal memperbarui absensi siswa.");
  },

  /**
   * Menyimpan / memperbarui data absensi sesi latihan employee/staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/{{sessionId}}/attendance/{{studentId}}
   */
  saveAttendance: async (sessionId: string | number, payload: any, studentId?: string | number) => {
    const targetStudentId = studentId || payload?.student_id || payload?.studentId || payload?.id;
    if (targetStudentId) {
      return await employeeService.updateStudentAttendance(sessionId, targetStudentId, payload);
    }

    const body = typeof payload === "string" ? payload : JSON.stringify(payload);
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/sessions/${sessionId}/attendance`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/employee/sessions/${sessionId}/attendance`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      }
    }
  },

  syncAttendance: async (sessionId: string | number, payload: any) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/sync-attendance`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  // ==================== 03 - LEAVES (CUTI) ====================
  /**
   * Mengambil riwayat pengajuan cuti pegawai / staf
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves
   */
  getEmployeeLeaves: async (params?: Record<string, any>) => {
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
      return await fetchApi<any>(`/api/pwa/employee/leaves${query}`, {
        method: "GET",
        requireAuth: true,
        sameOrigin: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      throw err;
    }
  },

  /**
   * Mengambil detail pengajuan cuti pegawai / staf berdasarkan ID
   * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves/{{employeeLeaveId}}
   */
  getEmployeeLeaveDetail: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/leaves/${id}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/leaves/${id}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/employee/leaves/${id}`, {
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
   * Membatalkan / menghapus pengajuan cuti pegawai (jika status masih pending)
   * DELETE {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves/{{employeeLeaveId}}
   */
  cancelEmployeeLeave: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/leaves/${id}`, {
        method: "DELETE",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/leaves/${id}`, {
          method: "DELETE",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        try {
          return await fetchApi<any>(`/api/v1/employee/leaves/${id}`, {
            method: "DELETE",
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
   * Mengajukan cuti / izin pegawai / staf
   * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves
   */
  createEmployeeLeave: async (payload: EmployeeLeavePayload | FormData | Record<string, any>) => {
    const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
    const body = isFormData ? payload : JSON.stringify(payload);

    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/leaves`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/leaves`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        throw err;
      }
    }
  },

  // ==================== 03 - STUDENT LEAVES (IZIN SISWA) ====================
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
      return await fetchApi<any>(`/api/v1/pwa/employee/student-leaves${query}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/student-leaves${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves${query}`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    }
  },

  getStudentLeaveDetail: async (id: string | number) => {
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/student-leaves/${id}`, {
        method: "GET",
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/student-leaves/${id}`, {
          method: "GET",
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves/${id}`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    }
  },

  approveStudentLeave: async (id: string | number, notes?: string) => {
    const body = notes ? JSON.stringify({ notes, reason: notes }) : undefined;
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/student-leaves/${id}/approve`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/student-leaves/${id}/approve`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves/${id}/approve`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    }
  },

  rejectStudentLeave: async (id: string | number, reason?: string) => {
    const text = reason || "Ditolak oleh Admin";
    const body = JSON.stringify({ reason: text, notes: text, rejection_reason: text });
    try {
      return await fetchApi<any>(`/api/v1/pwa/employee/student-leaves/${id}/reject`, {
        method: "POST",
        body,
        headers: { "X-Active-Actor": "employee" },
        requireAuth: true,
      });
    } catch (err: any) {
      if (err?.status && err.status !== 404 && err.status !== 405) {
        throw err;
      }
      try {
        return await fetchApi<any>(`/pwa/employee/student-leaves/${id}/reject`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "employee" },
          requireAuth: true,
        });
      } catch {
        return await fetchApi<any>(`/api/v1/pwa/coach/student-leaves/${id}/reject`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }
    }
  },

  // ==================== 04 - INJURIES (CIDERA) ====================
  getInjuries: async (params?: Record<string, any>) => {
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
    return fetchApi<any>(`/api/v1/pwa/employee/injuries${query}`, {
      method: "GET",
      requireAuth: true,
    });
  },

  recordInjury: async (payload: any) => {
    return fetchApi<any>(`/api/v1/pwa/employee/injuries`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  approveInjury: async (id: string | number, note?: string) => {
    const body = note ? JSON.stringify({ note, reason: note }) : undefined;
    return fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/approve`, {
      method: "POST",
      body,
      headers: { "X-Active-Actor": "employee" },
      requireAuth: true,
    });
  },

  rejectInjury: async (id: string | number, reason?: string) => {
    const text = reason || "Ditolak oleh Pelatih";
    const body = JSON.stringify({ reason: text, note: text });
    return fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/reject`, {
      method: "POST",
      body,
      headers: { "X-Active-Actor": "employee" },
      requireAuth: true,
    });
  },

  resolveInjury: async (id: string | number, notes?: string) => {
    return fetchApi<any>(`/api/v1/pwa/employee/injuries/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({ notes }),
      requireAuth: true,
    });
  },

  // ==================== 05 - MATERIALS ====================
  getMaterials: async () => {
    return fetchApi<any>(`/api/v1/pwa/employee/materials`, {
      method: "GET",
      requireAuth: true,
    });
  },

  createMaterial: async (payload: any) => {
    return fetchApi<any>(`/api/v1/pwa/employee/materials`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },
};
