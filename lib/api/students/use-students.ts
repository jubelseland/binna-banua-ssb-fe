/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { studentsService } from "./students.service";
import { isAxiosError } from "axios";

export function useStudentProfile() {
  return useQuery({
    queryKey: ["student", "me"],
    queryFn: async () => {
      try {
        const response = await studentsService.getStudentProfile();
        const data =
          response && typeof response === "object" && "data" in response
            ? (response as any).data
            : response;
        return data ?? null;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn(
            "Gagal mengambil profil siswa:",
            error.response?.data?.message || error.message,
          );
          return null;
        }
        console.warn("Gagal mengambil profil siswa:", error);
        return null;
      }
    },
    retry: false, // Jangan diulang terus menerus kalau memang gagal/belum login
  });
}

export function useStudentSessions(params?: Record<string, any>) {
  return useQuery({
    queryKey: ["student", "sessions", params],
    queryFn: async () => {
      try {
        const response = await studentsService.getStudentSessions(params);
        return response ?? null;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn(
            "Gagal mengambil sesi latihan siswa:",
            error.response?.data?.message || error.message,
          );
          return null;
        }
        console.warn("Gagal mengambil sesi latihan siswa:", error);
        return null;
      }
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    retry: 1,
  });
}

export function useStudentSessionDetail(id?: string | number | null) {
  return useQuery({
    queryKey: ["student", "session", id],
    queryFn: async () => {
      if (!id || String(id).startsWith("ses-")) return null;
      try {
        const response = await studentsService.getStudentSessionDetail(id);
        if (typeof window !== "undefined") {
          console.log(`[DEBUG Student Session Detail ${id}]:`, response);
        }
        return response ?? null;
      } catch (error) {
        console.warn(`Gagal mengambil detail sesi ${id}:`, error);
        return null;
      }
    },
    enabled: Boolean(id && !String(id).startsWith("ses-")),
  });
}

export function useStudentGuardians() {
  return useQuery({
    queryKey: ["student", "guardians"],
    queryFn: async () => {
      try {
        const response = await studentsService.getStudentGuardians();
        const data =
          response && typeof response === "object" && "data" in response
            ? (response as any).data
            : response;
        return Array.isArray(data) ? data : [];
      } catch (error) {
        console.warn("Gagal mengambil data wali siswa:", error);
        return [];
      }
    },
    staleTime: 60 * 1000,
  });
}

export function useUpdateStudentProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      return await studentsService.updateStudentProfile(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

export function useUpdateStudentGuardian() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      guardianId,
      payload,
    }: {
      guardianId: string | number;
      payload: {
        occupation?: string;
        address?: string;
        name?: string;
        phone?: string;
        relation?: string;
      };
    }) => {
      return await studentsService.updateStudentGuardian(guardianId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student", "guardians"] });
      queryClient.invalidateQueries({ queryKey: ["student", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

export function useUpdateStudentPhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      return await studentsService.updateStudentPhoto(file);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
}

export function useScanAttendanceQr() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (qrTokenOrPayload: string | Record<string, any>) => {
      return await studentsService.scanAttendanceQr(qrTokenOrPayload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student", "sessions"] });
      queryClient.invalidateQueries({ queryKey: ["student", "me"] });
      queryClient.invalidateQueries({ queryKey: ["student", "attendance"] });
      queryClient.invalidateQueries({
        queryKey: ["student", "attendance-summary"],
      });
    },
  });
}

export function useStudentAttendance(
  params?: Record<string, any>,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["student", "attendance", params],
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      try {
        const response = await studentsService.getStudentAttendance(params);
        if (typeof window !== "undefined") {
          console.log("[DEBUG Student Attendance API Response]:", response);
        }
        return response ?? null;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn(
            "Gagal mengambil data absensi siswa:",
            error.response?.data?.message || error.message,
          );
          return null;
        }
        console.warn("Gagal mengambil data absensi siswa:", error);
        return null;
      }
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    retry: 1,
  });
}

export function useStudentAttendanceSummary(
  params?: Record<string, any>,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["student", "attendance-summary", params],
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      try {
        const response =
          await studentsService.getStudentAttendanceSummary(params);
        if (typeof window !== "undefined") {
          console.log(
            "[DEBUG Student Attendance Summary API Response]:",
            response,
          );
        }
        return response ?? null;
      } catch (error) {
        if (isAxiosError(error)) {
          console.warn(
            "Gagal mengambil ringkasan absensi siswa:",
            error.response?.data?.message || error.message,
          );
          return null;
        }
        console.warn("Gagal mengambil ringkasan absensi siswa:", error);
        return null;
      }
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
