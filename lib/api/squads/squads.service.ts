import { fetchApi } from "@/lib/api/core/api";
import { getMockSquadStudents } from "./squads.mock";
import {
  squadStudentListResponseSchema,
  type SquadStudentListResponse,
} from "./squads.schemas";

/**
 * Live contract:
 *   GET /api/v1/pwa/student/squads/:squadId/students
 */
const SQUAD_API_ENABLED = true;

const SQUAD_STUDENT_PATHS = (squadId: string) => [
  `/api/v1/pwa/student/squads/${squadId}/students`,
  `/pwa/student/squads/${squadId}/students`,
  `/api/v1/pwa/student/squads/${squadId}/members`,
  `/api/v1/pwa/student/teams/${squadId}/students`,
  `/pwa/student/teams/${squadId}/students`,
  `/api/v1/pwa/student/squad/${squadId}/students`,
];

function asList(
  data: SquadStudentListResponse["data"],
  message = "Daftar siswa dalam tim berhasil diambil",
): SquadStudentListResponse {
  return { success: true, message, data: data ?? [] };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

export const squadsService = {
  listStudents: async (squadId: string) => {
    if (!SQUAD_API_ENABLED) {
      return wait(asList(getMockSquadStudents()));
    }

    let lastError: unknown;
    for (const path of SQUAD_STUDENT_PATHS(squadId)) {
      try {
        const raw = await fetchApi<unknown>(path, { method: "GET", requireAuth: true });
        return squadStudentListResponseSchema.parse(raw);
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError;
  },
};
