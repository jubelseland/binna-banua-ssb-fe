import { fetchApi } from "@/lib/api/core/api";
import { extractMaterialFromSession } from "./materials.catalog";
import { getMockMaterial } from "./materials.mock";
import type {
  MaterialSessionHint,
  TrainingMaterial,
  TrainingMaterialResponse,
} from "./materials.schemas";

/**
 * Live path uses student session detail:
 *   GET /api/v1/pwa/student/sessions/:id
 * Set false only for offline demo. Jangan overlay mock saat API sudah bisa diambil.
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
  try {
    return await fetchApi<unknown>(`/api/v1/pwa/student/sessions/${sessionId}`, {
      method: "GET",
      requireAuth: true,
    });
  } catch (err) {
    try {
      return await fetchApi<unknown>(`/pwa/student/sessions/${sessionId}`, {
        method: "GET",
        requireAuth: true,
      });
    } catch {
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
