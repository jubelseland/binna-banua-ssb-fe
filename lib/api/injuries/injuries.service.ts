import { fetchApi } from "@/lib/api/core/api";
import { resolveAvatarUrl } from "@/lib/auth/config";
import {
  createMockInjury,
  listMockInjuries,
  recommendMockInjury,
  updateMockInjuryStatus,
} from "./injuries.mock";
import {
  studentInjuryDetailResponseSchema,
  studentInjuryListResponseSchema,
  submitInjuryPayloadSchema,
  submitInjuryResponseSchema,
  type CreateInjuryPayload,
  type InjuryListResponse,
  type InjuryMutationResponse,
  type InjuryStatus,
  type RecommendInjuryPayload,
  type SubmitInjuryPayload,
  type StudentInjury,
  type StudentInjuryDetailResponse,
  type StudentInjuryListResponse,
} from "./injuries.schemas";

/**
 * Flag untuk mengaktifkan API backend secara default.
 * Jika endpoint gagal dijangkau atau offline, otomatis fallback ke mock localStorage.
 */
const INJURY_API_ENABLED = true;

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

const studentCategoryLabels: Record<string, string> = {
  lutut: "Cedera lutut / ACL",
  engkel: "Cedera kaki",
  paha: "Cedera paha / hamstring",
  kepala: "Cedera kepala / benturan",
  bahu: "Cedera bahu / tangan",
  lainnya: "Cedera lainnya",
};

function normalizeStudentInjury(item: any): StudentInjury {
  const category = String(item?.category || item?.category_id || "lainnya").toLowerCase();
  return {
    id: String(item?.id || ""),
    student_id: item?.student_id ? String(item.student_id) : null,
    category: studentCategoryLabels[category] || String(item?.category || "Cedera lainnya"),
    detail: String(item?.detail || item?.description || item?.notes || ""),
    status: item?.status ? String(item.status) : null,
    status_code: item?.status_code ? String(item.status_code) : null,
    reviewed_by: item?.reviewed_by ?? null,
    reviewed_at: item?.reviewed_at ? String(item.reviewed_at) : null,
    review_note: item?.review_note ? String(item.review_note) : null,
    created_at: item?.created_at ? String(item.created_at) : null,
    updated_at: item?.updated_at ? String(item.updated_at) : null,
  };
}

function asStudentList(items: any[], message = "OK"): StudentInjuryListResponse {
  return {
    success: true,
    message,
    data: items.map(normalizeStudentInjury),
  };
}

function asStudentDetail(item: any, message = "OK"): StudentInjuryDetailResponse {
  return {
    success: true,
    message,
    data: item ? normalizeStudentInjury(item) : null,
  };
}

export function normalizeInjuryReport(item: any) {
  const student = item.student || item.user || {};
  const studentName =
    item.student_name ||
    student.name ||
    student.full_name ||
    student.nama ||
    "Siswa";

  const squad = item.squad || student.squad || {};
  const studentClass =
    item.student_class ||
    squad.name ||
    squad.nama ||
    student.age_category ||
    student.ku ||
    item.ku ||
    "KU-SSB";

  const studentAvatar =
    item.student_avatar ||
    student.avatar ||
    student.photo_url ||
    student.photo ||
    student.photo_path ||
    null;

  let categoryId = String(item.category_id || item.category || item.body_part || item.title || "lainnya").toLowerCase();
  if (categoryId.includes("lutut") || categoryId.includes("knee")) categoryId = "lutut";
  else if (categoryId.includes("engkel") || categoryId.includes("ankle")) categoryId = "engkel";
  else if (categoryId.includes("paha") || categoryId.includes("hamstring") || categoryId.includes("thigh")) categoryId = "paha";
  else if (categoryId.includes("kepala") || categoryId.includes("head")) categoryId = "kepala";
  else if (categoryId.includes("bahu") || categoryId.includes("shoulder")) categoryId = "bahu";
  else categoryId = "lainnya";

  let severity = String(item.severity || "sedang").toLowerCase();
  if (severity.includes("ringan") || severity.includes("mild") || severity.includes("low")) severity = "ringan";
  else if (severity.includes("berat") || severity.includes("severe") || severity.includes("high")) severity = "berat";
  else severity = "sedang";

  let status = String(item.status_code || item.status || "pending").toLowerCase();
  if (status.includes("recover") && (status.includes("ed") || status.includes("sembuh") || status.includes("pulih"))) {
    status = "recovered";
  } else if (status.includes("recovering") || status.includes("rawat") || status.includes("pemulihan")) {
    status = "recovering";
  } else if (status.includes("reject") || status.includes("tolak")) {
    status = "rejected";
  } else if (status.includes("review") || status.includes("tinjau") || status.includes("proses") || status.includes("approve") || status.includes("setuju")) {
    status = "reviewed";
  } else {
    status = "pending";
  }

  const occurredOn =
    item.occurred_on ||
    item.injury_date ||
    item.date ||
    (item.created_at ? String(item.created_at).substring(0, 10) : new Date().toISOString().substring(0, 10));

  const description =
    item.description ||
    item.detail ||
    item.notes ||
    item.chronology ||
    item.kronologi ||
    item.keterangan ||
    "Laporan cedera dari siswa.";

  const canTrain = item.can_train !== undefined ? Boolean(item.can_train) : severity === "ringan";

  let recommendation = item.recommendation || null;
  if (!recommendation && (item.review_note || item.coach_note || item.recommendation_note)) {
    recommendation = {
      note: item.review_note || item.coach_note || item.recommendation_note || "",
      coach_name: item.coach_name || item.reviewed_by?.email || "Pelatih",
      created_at: item.reviewed_at || item.recommended_at || item.updated_at || new Date().toISOString(),
      referrals: Array.isArray(item.referrals) ? item.referrals : [],
    };
  }

  return {
    id: String(item.id),
    student_id: String(item.student_id || student.id || "0"),
    student_name: studentName,
    student_class: studentClass,
    student_avatar: studentAvatar ? resolveAvatarUrl(String(studentAvatar)) : null,
    category_id: categoryId as any,
    occurred_on: occurredOn,
    severity: severity as any,
    description,
    can_train: canTrain,
    status: status as any,
    recommendation,
    created_at: item.created_at || new Date().toISOString(),
    updated_at: item.updated_at || new Date().toISOString(),
  };
}

export const injuriesService = {
  listMine: async (studentId?: string): Promise<StudentInjuryListResponse> => {
    if (!INJURY_API_ENABLED) {
      return wait(asStudentList(listMockInjuries(studentId)));
    }

    try {
      let res: any;
      try {
        res = await fetchApi<any>("/api/v1/pwa/student/injuries", {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>("/pwa/student/injuries", {
          method: "GET",
          requireAuth: true,
        });
      }

      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.injuries)
        ? res.injuries
        : null;

      const studentResponse = studentInjuryListResponseSchema.safeParse(res);
      if (studentResponse.success && !studentId) {
        return studentResponse.data;
      }

      if (list) {
        const filteredList = studentId
          ? list.filter((item: any) => String(item?.student_id || "") === String(studentId))
          : list;
        return asStudentList(filteredList);
      }

      return wait(asStudentList(listMockInjuries(studentId)));
    } catch {
      return wait(asStudentList(listMockInjuries(studentId)));
    }
  },

  getMineById: async (id: string): Promise<StudentInjuryDetailResponse> => {
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/student/injuries/${encodeURIComponent(id)}`, {
          method: "GET",
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>(`/pwa/student/injuries/${encodeURIComponent(id)}`, {
          method: "GET",
          requireAuth: true,
        });
      }

      const studentResponse = studentInjuryDetailResponseSchema.safeParse(res);
      if (studentResponse.success) return studentResponse.data;

      const item = res?.data ?? res;
      return asStudentDetail(item);
    } catch (error) {
      const local = listMockInjuries().find((item) => String(item.id) === String(id));
      if (local) return wait(asStudentDetail(local));
      throw error;
    }
  },

  /**
   * Mengambil daftar laporan cedera untuk pelatih
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries
   */
  listCoach: async () => {
    if (!INJURY_API_ENABLED) {
      return wait(asList(listMockInjuries()));
    }

    try {
      let res: any;
      try {
        res = await fetchApi<any>("/api/v1/pwa/coach/injuries", {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>("/pwa/coach/injuries", {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }

      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.injuries)
        ? res.injuries
        : null;

      if (list && list.length > 0) {
        return asList(list.map(normalizeInjuryReport));
      }
      if (list && list.length === 0) {
        return asList([]);
      }
      return wait(asList(listMockInjuries()));
    } catch (error) {
      console.warn("Gagal memuat API cedera pelatih, beralih ke cache/mock:", error);
      return wait(asList(listMockInjuries()));
    }
  },

  /**
   * Mengambil detail satu laporan cedera
   * GET {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id
   */
  getDetail: async (id: string | number) => {
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>(`/pwa/coach/injuries/${id}`, {
          method: "GET",
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      }

      const item = res?.data ?? res;
      if (item && item.id) {
        return asMutation(normalizeInjuryReport(item));
      }
      const local = listMockInjuries().find((i) => String(i.id) === String(id));
      if (local) {
        return wait(asMutation(local));
      }
      return asMutation(normalizeInjuryReport(item));
    } catch (error) {
      const local = listMockInjuries().find((i) => String(i.id) === String(id));
      if (local) {
        return wait(asMutation(local));
      }
      throw error;
    }
  },

  /**
   * Menyetujui laporan cedera siswa
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id/approve
   */
  approve: async (id: string | number, payload?: { note?: string; notes?: string }) => {
    const text = payload?.note || payload?.notes || "Disetujui oleh Pelatih";
    const body = JSON.stringify({ note: text, notes: text, reason: text });
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/approve`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          res = await fetchApi<any>(`/pwa/coach/injuries/${id}/approve`, {
            method: "POST",
            body,
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: "reviewed" }),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        }
      }

      return asMutation(
        res?.data ? normalizeInjuryReport(res.data) : (res as any),
        "Laporan cedera disetujui."
      );
    } catch {
      const local = listMockInjuries().find((item) => String(item.id) === String(id));
      if (!local) throw new Error("Laporan cedera gagal disetujui.");
      return wait(asMutation(updateMockInjuryStatus(String(id), "reviewed"), "Laporan cedera disetujui."));
    }
  },

  /**
   * Menolak laporan cedera siswa
   * POST {{baseUrl}}{{apiBasePath}}/pwa/coach/injuries/:id/reject
   */
  reject: async (id: string | number, payload?: { reason?: string; note?: string; notes?: string }) => {
    const text = payload?.reason || payload?.note || payload?.notes || "Ditolak oleh Pelatih";
    const body = JSON.stringify({ reason: text, note: text, notes: text });
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/reject`, {
          method: "POST",
          body,
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          res = await fetchApi<any>(`/pwa/coach/injuries/${id}/reject`, {
            method: "POST",
            body,
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: "rejected", reason: text }),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        }
      }

      return asMutation(
        res?.data ? normalizeInjuryReport(res.data) : (res as any),
        "Laporan cedera ditolak."
      );
    } catch {
      const local = listMockInjuries().find((item) => String(item.id) === String(id));
      if (!local) throw new Error("Laporan cedera gagal ditolak.");
      return wait(asMutation(updateMockInjuryStatus(String(id), "rejected"), "Laporan cedera ditolak."));
    }
  },

  create: async (payload: CreateInjuryPayload | SubmitInjuryPayload) => {
    if ("category" in payload) {
      const body = submitInjuryPayloadSchema.parse(payload);
      let response: unknown;
      try {
        response = await fetchApi<unknown>("/api/v1/pwa/student/injuries", {
          method: "POST",
          body: JSON.stringify(body),
          requireAuth: true,
        });
      } catch {
        response = await fetchApi<unknown>("/pwa/student/injuries", {
          method: "POST",
          body: JSON.stringify(body),
          requireAuth: true,
        });
      }
      return submitInjuryResponseSchema.parse(response);
    }

    try {
      let res: any;
      try {
        res = await fetchApi<any>("/api/v1/pwa/student/injuries", {
          method: "POST",
          body: JSON.stringify(payload),
          requireAuth: true,
        });
      } catch {
        res = await fetchApi<any>("/pwa/student/injuries", {
          method: "POST",
          body: JSON.stringify(payload),
          requireAuth: true,
        });
      }

      createMockInjury(payload);
      return asMutation(
        res?.data ? normalizeInjuryReport(res.data) : createMockInjury(payload),
        "Pengajuan cedera terkirim."
      );
    } catch {
      return wait(asMutation(createMockInjury(payload), "Pengajuan cedera terkirim."));
    }
  },

  recommend: async (id: string, payload: RecommendInjuryPayload) => {
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/recommend`, {
          method: "PATCH",
          body: JSON.stringify(payload),
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          res = await fetchApi<any>(`/pwa/coach/injuries/${id}/recommend`, {
            method: "PATCH",
            body: JSON.stringify(payload),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        }
      }

      recommendMockInjury(id, payload);
      return asMutation(
        res?.data ? normalizeInjuryReport(res.data) : (res as any),
        "Rekomendasi tersimpan."
      );
    } catch {
      return wait(asMutation(recommendMockInjury(id, payload), "Rekomendasi tersimpan."));
    }
  },

  updateStatus: async (id: string, status: InjuryStatus) => {
    try {
      let res: any;
      try {
        res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
          headers: { "X-Active-Actor": "coach" },
          requireAuth: true,
        });
      } catch {
        try {
          res = await fetchApi<any>(`/pwa/coach/injuries/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        } catch {
          res = await fetchApi<any>(`/api/v1/pwa/coach/injuries/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
            headers: { "X-Active-Actor": "coach" },
            requireAuth: true,
          });
        }
      }

      updateMockInjuryStatus(id, status);
      return asMutation(
        res?.data ? normalizeInjuryReport(res.data) : (res as any),
        "Status cedera diperbarui."
      );
    } catch {
      return wait(asMutation(updateMockInjuryStatus(id, status), "Status cedera diperbarui."));
    }
  },
};
