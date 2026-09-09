/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { employeeService } from "./employee.service";
import { isAxiosError } from "axios";

export function useEmployeeProfile() {
  return useQuery({
    queryKey: ["employee", "me"],
    queryFn: async () => {
      try {
        const response = await employeeService.getProfile();
        const data =
          response && typeof response === "object" && "data" in response
            ? (response as any).data
            : response;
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

export function useUpdateEmployeeProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, any>) => employeeService.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}
