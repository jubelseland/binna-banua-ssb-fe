import { useQuery } from "@tanstack/react-query";
import { studentsService } from "./students.service";
import { isAxiosError } from "axios";

export function useStudentProfile() {
  return useQuery({
    queryKey: ["student", "me"],
    queryFn: async () => {
      try {
        const response = await studentsService.getStudentProfile();
        return response.data; // Mengembalikan data profil siswa langsung
      } catch (error) {
        if (isAxiosError(error)) {
          throw new Error(error.response?.data?.message || "Gagal mengambil profil siswa");
        }
        throw error;
      }
    },
    retry: false, // Jangan diulang terus menerus kalau memang gagal/belum login
  });
}
