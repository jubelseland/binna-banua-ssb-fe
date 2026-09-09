import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { schedulesService } from "./schedules.service";
import type { GetSchedulesParams } from "./schedules.schemas";
import { isAxiosError } from "axios";

export function useCoachSchedules(params?: GetSchedulesParams | Record<string, any>) {
  return useQuery({
    queryKey: ["schedules", "coach", params],
    queryFn: async () => {
      try {
        const response: any = await schedulesService.getCoachSessions(params);
        if (!response) return [];
        if (Array.isArray(response)) return response;
        if (Array.isArray(response.data)) return response.data;
        if (response.data && Array.isArray(response.data.data)) return response.data.data;
        if (Array.isArray(response.sessions)) return response.sessions;
        if (Array.isArray(response.schedules)) return response.schedules;
        if (Array.isArray(response.items)) return response.items;
        return response.data ?? response;
      } catch (error) {
        if (isAxiosError(error)) {
          throw new Error(error.response?.data?.message || "Gagal mengambil jadwal pelatih");
        }
        throw error;
      }
    },
  });
}

export function useOpenCoachSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      return await schedulesService.openSession(sessionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedules", "coach"] });
    },
  });
}

export function useCloseCoachSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      return await schedulesService.closeSession(sessionId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schedules", "coach"] });
    },
  });
}
