import { fetchApi } from "@/lib/api/core/api";
import { type GetSchedulesParams, type ScheduleResponse } from "./schedules.schemas";

export const schedulesService = {
  /**
   * Mengambil daftar jadwal (schedules) dari server.
   * Mendukung filter berdasarkan parameter seperti rentang tanggal dan sort.
   */
  getSchedules: async (params?: GetSchedulesParams) => {
    // Bangun URL dengan query string (jika ada)
    const url = new URL("/api/v1/schedules", "http://localhost"); // host dummy untuk membantu build query
    
    if (params) {
      if (params.page) url.searchParams.append("page", params.page.toString());
      if (params.per_page) url.searchParams.append("per_page", params.per_page.toString());
      if (params.sort) url.searchParams.append("sort", params.sort);
      if (params.batch_id) url.searchParams.append("batch_id", params.batch_id);
      if (params.date_from) url.searchParams.append("date_from", params.date_from);
      if (params.date_to) url.searchParams.append("date_to", params.date_to);
    }

    // Ekstrak relative path beserta query string
    const endpoint = `${url.pathname}${url.search}`;

    return fetchApi<ScheduleResponse>(endpoint, {
      method: "GET",
      requireAuth: true,
    });
  },
};
