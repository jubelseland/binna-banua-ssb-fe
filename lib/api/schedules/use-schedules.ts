import { useQuery } from "@tanstack/react-query";
import { schedulesService } from "./schedules.service";
import type { GetSchedulesParams } from "./schedules.schemas";
import { isAxiosError } from "axios";

export function useCoachSchedules(params?: GetSchedulesParams) {
  return useQuery({
    queryKey: ["schedules", "coach", params],
    queryFn: async () => {
      try {
        const response = await schedulesService.getSchedules(params);
        return response.data; // Mengembalikan array schedule langsung
      } catch (error) {
        if (isAxiosError(error)) {
          throw new Error(error.response?.data?.message || "Gagal mengambil jadwal");
        }
        throw error;
      }
    },
  });
}
