import { fetchApi } from "@/lib/api/core/api";
import {
  createMockInjury,
  listMockInjuries,
  recommendMockInjury,
  updateMockInjuryStatus,
} from "./injuries.mock";
import {
  type CreateInjuryPayload,
  type InjuryListResponse,
  type InjuryMutationResponse,
  type InjuryStatus,
  type RecommendInjuryPayload,
} from "./injuries.schemas";

/**
 * Flip this flag when backend injury endpoints are live.
 * Expected contract:
 *   GET    /api/v1/pwa/student/injuries
 *   POST   /api/v1/pwa/student/injuries
 *   GET    /api/v1/pwa/coach/injuries
 *   PATCH  /api/v1/pwa/coach/injuries/:id/recommend
 *   PATCH  /api/v1/pwa/coach/injuries/:id/status
 */
const INJURY_API_ENABLED = false;

function asList(data: InjuryListResponse["data"], message = "OK"): InjuryListResponse {
  return { success: true, message, data };
}

function asMutation(data: InjuryMutationResponse["data"], message = "OK"): InjuryMutationResponse {
  return { success: true, message, data };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

export const injuriesService = {
  listMine: async (studentId: string) => {
    if (!INJURY_API_ENABLED) {
      return wait(asList(listMockInjuries(studentId)));
    }

    return fetchApi<InjuryListResponse>("/api/v1/pwa/student/injuries", {
      method: "GET",
      requireAuth: true,
    });
  },

  listCoach: async () => {
    if (!INJURY_API_ENABLED) {
      return wait(asList(listMockInjuries()));
    }

    return fetchApi<InjuryListResponse>("/api/v1/pwa/coach/injuries", {
      method: "GET",
      requireAuth: true,
    });
  },

  create: async (payload: CreateInjuryPayload) => {
    if (!INJURY_API_ENABLED) {
      return wait(asMutation(createMockInjury(payload), "Pengajuan cedera terkirim."));
    }

    return fetchApi<InjuryMutationResponse>("/api/v1/pwa/student/injuries", {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  recommend: async (id: string, payload: RecommendInjuryPayload) => {
    if (!INJURY_API_ENABLED) {
      return wait(asMutation(recommendMockInjury(id, payload), "Rekomendasi tersimpan."));
    }

    return fetchApi<InjuryMutationResponse>(`/api/v1/pwa/coach/injuries/${id}/recommend`, {
      method: "PATCH",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  updateStatus: async (id: string, status: InjuryStatus) => {
    if (!INJURY_API_ENABLED) {
      return wait(asMutation(updateMockInjuryStatus(id, status), "Status cedera diperbarui."));
    }

    return fetchApi<InjuryMutationResponse>(`/api/v1/pwa/coach/injuries/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
      requireAuth: true,
    });
  },
};
