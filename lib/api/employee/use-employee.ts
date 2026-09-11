import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { employeeService, type UpdateEmployeeProfilePayload, type EmployeeLeavePayload } from "./employee.service";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { isAxiosError } from "axios";

/**
 * Hook untuk mengambil profil employee/staf yang sedang login
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/me
 */
export function useEmployeeProfile(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "me"],
    enabled: options?.enabled !== undefined ? options.enabled : true,
    queryFn: async () => {
      try {
        const response = await employeeService.getProfile();
        let data =
          response && typeof response === "object" && "data" in response
            ? (response as any).data
            : response;

        if (data && typeof data === "object") {
          if ("employee" in data && data.employee && typeof data.employee === "object") {
            data = { ...data, ...data.employee };
          }

          data.birth_date = data.birth_date || data.birthdate || data.date_of_birth || data.dob || data.tanggal_lahir || data.tgl_lahir || null;
          data.birth_place = data.birth_place || data.birthplace || data.tempat_lahir || null;
          data.join_date = data.join_date || data.joined_at || data.hire_date || data.hired_at || data.start_date || data.tanggal_masuk || data.tgl_masuk || data.tanggal_bergabung || data.tgl_bergabung || data.created_at || null;

          const resolvedName = data.full_name || data.name || data.user?.name;
          if (resolvedName) {
            const store = usePwaUserStore.getState();
            // Hanya perbarui nama global jika aktor yang sedang aktif memang employee/staf, bukan pelatih
            const isEmployeeActor =
              store.user?.active_actor === "employee" ||
              store.user?.role === "employee" ||
              store.user?.role === "admin";
            if (isEmployeeActor && store.user && store.user.name !== resolvedName) {
              store.updateUser({ name: resolvedName });
            }
          }
        }

        return data ?? null;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn("Gagal mengambil profil employee:", error.response?.data?.message || error.message);
          return null;
        }
        console.warn("Gagal mengambil profil employee:", error);
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook mutasi untuk memperbarui profil employee/staf
 * PUT/PATCH {{baseUrl}}{{apiBasePath}}/pwa/employee/me
 * Payload: { full_name, phone, address, birth_place, gender, religion }
 */
export function useUpdateEmployeeProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateEmployeeProfilePayload | FormData) => employeeService.updateProfile(data),
    onSuccess: (_, variables) => {
      if (typeof variables === "object" && !(variables instanceof FormData)) {
        if (variables.full_name) {
          const store = usePwaUserStore.getState();
          if (store.user && store.user.name !== variables.full_name) {
            store.updateUser({ name: variables.full_name });
          }
        }
      }
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
    },
  });
}

/**
 * Hook mutasi untuk mengunggah foto profil employee/staf
 * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/me/photo
 */
export function useUploadEmployeePhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File | FormData) => employeeService.uploadPhoto(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
    },
  });
}

/**
 * Hook mutasi untuk absensi check-in pegawai / staf
 * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-in
 */
export function useEmployeeCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: FormData | Record<string, any>) => {
      return await employeeService.checkInAttendance(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "attendance"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "attendance", "today"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

/**
 * Hook mutasi untuk absensi check-out pegawai / staf
 * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-out
 */
export function useEmployeeCheckOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: FormData | Record<string, any>) => {
      return await employeeService.checkOutAttendance(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "attendance"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "attendance", "today"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

/**
 * Hook query untuk mengambil data presensi hari ini pegawai / staf
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/today
 */
export function useEmployeeTodayAttendance(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "attendance", "today"],
    queryFn: () => employeeService.getTodayAttendance(),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil riwayat / daftar presensi pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance
 */
export function useEmployeeAttendanceHistory(params?: Record<string, any>, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "attendance", "history", params],
    queryFn: () => employeeService.getAttendanceHistory(params),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil daftar / riwayat cuti pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves
 */
export function useEmployeeLeaves(params?: Record<string, any>, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["employee", "leaves", params],
    queryFn: () => employeeService.getEmployeeLeaves(params),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook mutasi untuk mengajukan cuti / izin pegawai
 * POST {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves
 */
export function useCreateEmployeeLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EmployeeLeavePayload | FormData | Record<string, any>) => {
      return await employeeService.createEmployeeLeave(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "leaves"] });
    },
  });
}

/**
 * Hook query untuk mengambil detail permohonan cuti pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves/:id
 */
export function useEmployeeLeaveDetail(
  id: string | number | null | undefined,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["employee", "leaves", "detail", id],
    queryFn: async () => {
      if (!id) return null;
      const response = await employeeService.getEmployeeLeaveDetail(id);
      return response?.data ?? response;
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook mutasi untuk membatalkan pengajuan cuti pegawai
 * DELETE {{baseUrl}}{{apiBasePath}}/pwa/employee/leaves/:id
 */
export function useCancelEmployeeLeave() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string | number) => {
      return await employeeService.cancelEmployeeLeave(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "leaves"] });
    },
  });
}

/**
 * Hook query untuk memfilter sesi pegawai berdasarkan kelompok usia (age_class_id) dan regu (squad_id)
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions/filters?age_class_id={{ageClassId}}&squad_id={{squadId}}
 */
export function useEmployeeSessionFilters(
  params?: {
    age_class_id?: string | number;
    squad_id?: string | number;
    [key: string]: any;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["employee", "sessions", "filters", params],
    queryFn: async () => {
      const response = await employeeService.getFilteredSessions(params);
      return response?.data ?? response;
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Hook query untuk mengambil daftar sesi jadwal latihan pegawai
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions?age_class_id={{ageClassId}}&squad_id={{squadId}}
 */
export function useEmployeeSessions(
  params?: {
    age_class_id?: string | number;
    squad_id?: string | number;
    [key: string]: any;
  },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["employee", "sessions", params],
    queryFn: async () => {
      const response = await employeeService.getSessions(params);
      return response?.data ?? response;
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}
