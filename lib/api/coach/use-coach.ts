/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { coachService } from "./coach.service";
import { employeeService } from "@/lib/api/employee/employee.service";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { isAxiosError } from "axios";

export function useCoachProfile() {
  return useQuery({
    queryKey: ["coach", "me"],
    queryFn: async () => {
      try {
        const response = await coachService.getProfile();
        const data =
          response && typeof response === "object" && "data" in response
            ? (response as any).data
            : response;
        return data ?? null;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn("Gagal mengambil profil pelatih:", error.response?.data?.message || error.message);
          return null;
        }
        console.warn("Gagal mengambil profil pelatih:", error);
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateCoachProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, any>) => coachService.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

/**
 * Hook pintar yang otomatis memilih antara `pwa/coach/me` atau `/pwa/employee/me`
 * berdasarkan active_actor atau role pengguna saat ini.
 */
export function useStaffOrCoachProfile() {
  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  return useQuery({
    queryKey: [isEmployee ? "employee" : "coach", "me"],
    queryFn: async () => {
      try {
        const response = isEmployee
          ? await employeeService.getProfile()
          : await coachService.getProfile();
        const data =
          response && typeof response === "object" && "data" in response
            ? (response as any).data
            : response;
        return data ?? null;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn(`Gagal mengambil profil ${isEmployee ? "employee" : "coach"}:`, error.response?.data?.message || error.message);
          return null;
        }
        console.warn(`Gagal mengambil profil ${isEmployee ? "employee" : "coach"}:`, error);
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
