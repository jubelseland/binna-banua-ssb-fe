import { fetchApi } from "@/lib/api/core/api";
import { type StudentProfileResponse } from "./students.schemas";

export const studentsService = {
  /**
   * Mengambil profil lengkap siswa yang sedang login.
   */
  getStudentProfile: async () => {
    return fetchApi<StudentProfileResponse>("/api/v1/student/me", {
      method: "GET",
      requireAuth: true,
    });
  },
};
