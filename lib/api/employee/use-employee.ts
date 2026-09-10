import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { employeeService, type UpdateEmployeeProfilePayload } from "./employee.service";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { isAxiosError } from "axios";

/**
 * Hook untuk mengambil profil employee/staf yang sedang login
 * GET {{baseUrl}}{{apiBasePath}}/pwa/employee/me
 */
export function useEmployeeProfile() {
  return useQuery({
    queryKey: ["employee", "me"],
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
            if (store.user && store.user.name !== resolvedName) {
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
