import { fetchApi } from "@/lib/api/core/api";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { extractMaterialFromSession } from "./materials.catalog";
import { getMockMaterial } from "./materials.mock";
import type {
  MaterialSessionHint,
  TrainingMaterial,
  TrainingMaterialResponse,
} from "./materials.schemas";

/**
 * Live path uses coach or student session detail:
 *   GET /api/v1/pwa/coach/sessions/:id
 *   GET /api/v1/pwa/student/sessions/:id
 */
const MATERI_API_ENABLED = true;

function asMaterial(data: TrainingMaterial | null, message = "OK"): TrainingMaterialResponse {
  return { success: true, message, data };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

function emptyMaterial(sessionId: string, hint?: MaterialSessionHint): TrainingMaterial {
  const title = hint?.title?.trim() && hint.title !== "-" ? hint.title.trim() : "Materi Latihan";
  return {
    id: `materi-${sessionId}`,
    session_id: sessionId,
    title,
    description: null,
    objective: null,
    focus: title,
    duration_minutes: null,
    steps: [],
    equipment: [],
    notes: null,
  };
}

async function fetchSessionDetail(sessionId: string) {
  const user = usePwaUserStore.getState().user;
  const isCoachOrEmployee =
    user?.active_actor === "coach" ||
    user?.active_actor === "employee" ||
    user?.role === "teacher" ||
    user?.role === "pelatih" ||
    user?.role === "employee" ||
    user?.role === "admin";

  const primaryUrl = isCoachOrEmployee
    ? `/api/v1/pwa/coach/sessions/${sessionId}`
    : `/api/v1/pwa/student/sessions/${sessionId}`;

  const fallbackUrl = isCoachOrEmployee
    ? `/pwa/coach/sessions/${sessionId}`
    : `/pwa/student/sessions/${sessionId}`;

  const actor = isCoachOrEmployee ? "coach" : "student";

  try {
    return await fetchApi<unknown>(primaryUrl, {
      method: "GET",
      headers: isCoachOrEmployee ? { "X-Active-Actor": "coach" } : undefined,
      requireAuth: true,
    });
  } catch (err) {
    try {
      return await fetchApi<unknown>(fallbackUrl, {
        method: "GET",
        headers: isCoachOrEmployee ? { "X-Active-Actor": actor } : undefined,
        requireAuth: true,
      });
    } catch {
      if (isCoachOrEmployee) {
        try {
          return await fetchApi<unknown>(`/api/v1/pwa/employee/sessions/${sessionId}`, {
            method: "GET",
            headers: { "X-Active-Actor": "employee" },
            requireAuth: true,
          });
        } catch {
          // ignore
        }
      }
      throw err;
    }
  }
}

export const materialsService = {
  getBySessionId: async (sessionId: string, hint?: MaterialSessionHint) => {
    if (!MATERI_API_ENABLED) {
      return wait(asMaterial(getMockMaterial(sessionId, hint?.title)));
    }

    try {
      const payload = await fetchSessionDetail(sessionId);
      return asMaterial(extractMaterialFromSession(payload, sessionId, hint));
    } catch {
      return asMaterial(emptyMaterial(sessionId, hint));
    }
  },
};
