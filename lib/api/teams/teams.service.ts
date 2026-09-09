import { fetchApi } from "@/lib/api/core/api";
import { getMockStudentTeam } from "./teams.mock";
import { type StudentTeam, type StudentTeamResponse } from "./teams.schemas";

/**
 * Flip this flag when backend team endpoints are live.
 * Expected contract:
 *   GET /api/v1/pwa/student/team
 * Siswa hanya punya 1 seat skuad. Response `data` berisi tim, pelatih, roster,
 * atau `null` jika belum terdaftar.
 */
const TEAM_API_ENABLED = false;

export type TeamCurrentUserInput = {
  id?: string | null;
  name?: string | null;
};

function asTeam(data: StudentTeam | null, message = "OK"): StudentTeamResponse {
  return { success: true, message, data };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

export const teamsService = {
  getMine: async (currentUser?: TeamCurrentUserInput) => {
    if (!TEAM_API_ENABLED) {
      return wait(asTeam(getMockStudentTeam(currentUser)));
    }

    return fetchApi<StudentTeamResponse>("/api/v1/pwa/student/team", {
      method: "GET",
      requireAuth: true,
    });
  },
};
