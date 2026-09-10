import { fetchApi } from "@/lib/api/core/api";
import {
  studentLeaveDetailResponseSchema,
  studentLeaveListResponseSchema,
  submitLeavePayloadSchema,
  submitLeaveResponseSchema,
  type SubmitLeavePayload,
} from "./leaves.schemas";

export const leavesService = {
  listMine: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/leaves", {
      method: "GET",
      requireAuth: true,
    });
    return studentLeaveListResponseSchema.parse(raw);
  },

  getMineById: async (leaveId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/leaves/${encodeURIComponent(leaveId)}`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentLeaveDetailResponseSchema.parse(raw);
  },

  create: async (payload: SubmitLeavePayload) => {
    const parsed = submitLeavePayloadSchema.parse(payload);
    const body = new FormData();
    body.append("start_date", parsed.start_date);
    body.append("end_date", parsed.end_date);
    body.append("reason", parsed.reason);
    if (parsed.attachment) body.append("attachment", parsed.attachment);

    const raw = await fetchApi<unknown>("/api/v1/pwa/student/leaves", {
      method: "POST",
      body,
      requireAuth: true,
    });
    return submitLeaveResponseSchema.parse(raw);
  },
};
