import { fetchApi } from "@/lib/api/core/api";
import { normalizeStudentTeam } from "./teams.catalog";
import { getMockStudentTeam } from "./teams.mock";
import {
  studentTeamApiResponseSchema,
  type StudentTeam,
  type StudentTeamResponse,
} from "./teams.schemas";

/**
 * Live contract:
 *   GET /api/v1/pwa/student/team
 * `data` berisi nama tim + coach_assignments, atau `null` jika belum terdaftar.
 * Roster pemain diambil terpisah dari GET /pwa/student/team/students.
 */
const TEAM_API_ENABLED = true;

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

async function fetchStudentTeam() {
  try {
    return await fetchApi<unknown>("/api/v1/pwa/student/team", {
      method: "GET",
      requireAuth: true,
    });
  } catch (err) {
    try {
      return await fetchApi<unknown>("/pwa/student/team", {
        method: "GET",
        requireAuth: true,
      });
    } catch {
      throw err;
    }
  }
}

export const teamsService = {
  getMine: async (currentUser?: TeamCurrentUserInput) => {
    if (!TEAM_API_ENABLED) {
      return wait(asTeam(getMockStudentTeam(currentUser)));
    }

    const raw = await fetchStudentTeam();
    const parsed = studentTeamApiResponseSchema.parse(raw);
    return asTeam(normalizeStudentTeam(parsed.data), parsed.message ?? "OK");
  },
};
