/* eslint-disable @typescript-eslint/no-explicit-any */
import { fetchApi } from "@/lib/api/core/api";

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
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  attachment?: File | string;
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

  // ==================== 01 - SESSIONS ====================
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
    return fetchApi<any>(`/api/v1/pwa/employee/sessions${query}`, {
      method: "GET",
      requireAuth: true,
    });
  },

  getTodaySessions: async () => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/today`, {
      method: "GET",
      requireAuth: true,
    });
  },

  getFilteredSessions: async (params?: Record<string, any>) => {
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
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/filter${query}`, {
      method: "GET",
      requireAuth: true,
    });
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
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/reschedule`, {
      method: "PATCH",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  cancelSession: async (id: string | number, reason?: string) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason: reason || "Dibatalkan oleh Admin" }),
      requireAuth: true,
    });
  },

  openSession: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/open`, {
      method: "POST",
      requireAuth: true,
    });
  },

  closeSession: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/close`, {
      method: "POST",
      requireAuth: true,
    });
  },

  generateQr: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${id}/generate-qr`, {
      method: "GET",
      requireAuth: true,
    });
  },

  // ==================== 02 - ATTENDANCE ====================
  getAttendance: async (sessionId: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance`, {
      method: "GET",
      requireAuth: true,
    });
  },

  saveAttendance: async (sessionId: string | number, payload: any) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/attendance`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  syncAttendance: async (sessionId: string | number, payload: any) => {
    return fetchApi<any>(`/api/v1/pwa/employee/sessions/${sessionId}/sync-attendance`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  // ==================== 03 - LEAVES (CUTI) ====================
  getEmployeeLeaves: async () => {
    return fetchApi<any>(`/api/v1/pwa/employee/leaves`, {
      method: "GET",
      requireAuth: true,
    });
  },

  createEmployeeLeave: async (payload: EmployeeLeavePayload) => {
    return fetchApi<any>(`/api/v1/pwa/employee/leaves`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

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
    return fetchApi<any>(`/api/v1/pwa/employee/student-leaves${query}`, {
      method: "GET",
      requireAuth: true,
    });
  },

  approveStudentLeave: async (id: string | number) => {
    return fetchApi<any>(`/api/v1/pwa/employee/student-leaves/${id}/approve`, {
      method: "POST",
      requireAuth: true,
    });
  },

  rejectStudentLeave: async (id: string | number, reason?: string) => {
    return fetchApi<any>(`/api/v1/pwa/employee/student-leaves/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: reason || "Ditolak oleh Admin" }),
      requireAuth: true,
    });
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
