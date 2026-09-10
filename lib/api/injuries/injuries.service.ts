import { fetchApi } from "@/lib/api/core/api";
import {
  listMockInjuries,
  recommendMockInjury,
  updateMockInjuryStatus,
} from "./injuries.mock";
import {
  studentInjuryDetailResponseSchema,
  studentInjuryListResponseSchema,
  submitInjuryPayloadSchema,
  submitInjuryResponseSchema,
  type InjuryListResponse,
  type InjuryMutationResponse,
  type InjuryStatus,
  type RecommendInjuryPayload,
  type SubmitInjuryPayload,
} from "./injuries.schemas";

/**
 * Flip this flag when backend injury endpoints are live.
 * Expected contract:
 *   GET    /api/v1/pwa/student/injuries
 *   GET    /api/v1/pwa/student/injuries/:id
 *   POST   /api/v1/pwa/student/injuries
 *   GET    /api/v1/pwa/coach/injuries
 *   PATCH  /api/v1/pwa/coach/injuries/:id/recommend
 *   PATCH  /api/v1/pwa/coach/injuries/:id/status
 */
const COACH_INJURY_API_ENABLED = false;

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
  listMine: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/injuries", {
      method: "GET",
      requireAuth: true,
    });
    return studentInjuryListResponseSchema.parse(raw);
  },

  getMineById: async (id: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/injuries/${encodeURIComponent(id)}`,
      {
        method: "GET",
        requireAuth: true,
      },
    );
    return studentInjuryDetailResponseSchema.parse(raw);
  },

  listCoach: async () => {
    if (!COACH_INJURY_API_ENABLED) {
      return wait(asList(listMockInjuries()));
    }

    return fetchApi<InjuryListResponse>("/api/v1/pwa/coach/injuries", {
      method: "GET",
      requireAuth: true,
    });
  },

  create: async (payload: SubmitInjuryPayload) => {
    const body = submitInjuryPayloadSchema.parse(payload);
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/injuries", {
      method: "POST",
      body: JSON.stringify(body),
      requireAuth: true,
    });
    return submitInjuryResponseSchema.parse(raw);
  },

  recommend: async (id: string, payload: RecommendInjuryPayload) => {
    if (!COACH_INJURY_API_ENABLED) {
      return wait(asMutation(recommendMockInjury(id, payload), "Rekomendasi tersimpan."));
    }

    return fetchApi<InjuryMutationResponse>(`/api/v1/pwa/coach/injuries/${id}/recommend`, {
      method: "PATCH",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },

  updateStatus: async (id: string, status: InjuryStatus) => {
    if (!COACH_INJURY_API_ENABLED) {
      return wait(asMutation(updateMockInjuryStatus(id, status), "Status cedera diperbarui."));
    }

    return fetchApi<InjuryMutationResponse>(`/api/v1/pwa/coach/injuries/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
      requireAuth: true,
    });
  },
};
