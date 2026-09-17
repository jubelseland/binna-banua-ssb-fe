import { fetchApi } from "@/lib/api/core/api";
import { getApiBaseUrl } from "@/lib/auth/config";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  createPaymentAttemptPayloadSchema,
  createPaymentAttemptResponseSchema,
  studentBillDetailResponseSchema,
  studentBillListResponseSchema,
  studentBillPaymentsResponseSchema,
  studentBillReceiptJsonSchema,
  studentBillsSummaryResponseSchema,
  studentPaymentHistoryResponseSchema,
  studentPaymentMethodsResponseSchema,
  type CreatePaymentAttemptPayload,
} from "./payments.schemas";

export interface StudentBillDownload {
  blob: Blob;
  fileName: string;
  mimeType: string;
}

export type StudentBillReceiptResult =
  | { kind: "json"; data: unknown }
  | { kind: "html"; html: string }
  | { kind: "file"; blob: Blob; mimeType: string; fileName: string };

function sanitizeFileName(value: string) {
  const lastSegment = value.replace(/\\/g, "/").split("/").pop() || "";
  return lastSegment
    .replace(/[<>:"|?*]/g, "-")
    .replace(/[\r\n]/g, "")
    .trim();
}

function fileNameFromDisposition(disposition: string | null) {
  if (!disposition) return null;

  const encodedMatch = disposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (encodedMatch?.[1]) {
    try {
      return sanitizeFileName(decodeURIComponent(encodedMatch[1].replace(/^"|"$/g, "")));
    } catch {
      // Fall through to the basic filename value.
    }
  }

  const basicMatch = disposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);
  const value = basicMatch?.[1] || basicMatch?.[2];
  return value ? sanitizeFileName(value) : null;
}

function extensionForMimeType(mimeType: string) {
  const normalized = mimeType.split(";")[0]?.trim().toLowerCase();
  const extensions: Record<string, string> = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "text/html": ".html",
  };
  return extensions[normalized] || "";
}

function resolveDownloadFileName(
  disposition: string | null,
  billId: string,
  mimeType: string,
) {
  const candidate = fileNameFromDisposition(disposition) || `kwitansi-${billId}`;
  if (/\.[a-z0-9]{2,8}$/i.test(candidate)) return candidate;
  return `${candidate}${extensionForMimeType(mimeType)}`;
}

function authHeaders(accept: string) {
  const headers: Record<string, string> = { Accept: accept };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  const actor = usePwaUserStore.getState().user?.active_actor;
  if (actor) headers["X-Active-Actor"] = actor;
  return headers;
}

async function downloadErrorMessage(response: Response, fallback: string) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      const payload = (await response.json()) as { message?: unknown };
      if (typeof payload.message === "string" && payload.message.trim()) {
        return payload.message;
      }
    } catch {
      return fallback;
    }
  }
  return fallback;
}

async function fetchAuthenticated(path: string, accept: string) {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "GET",
    cache: "no-store",
    headers: authHeaders(accept),
  });

  if (!response.ok) {
    if (response.status === 401) {
      tokenStore.clear();
      usePwaUserStore.getState().clearSession();
    }
    throw new Error(await downloadErrorMessage(response, "Kwitansi gagal dimuat."));
  }

  return response;
}

export const paymentsService = {
  listBills: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/bills", {
      method: "GET",
      requireAuth: true,
    });
    return studentBillListResponseSchema.parse(raw);
  },

  getBill: async (billId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentBillDetailResponseSchema.parse(raw);
  },

  getSummary: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/bills/summary", {
      method: "GET",
      requireAuth: true,
    });
    return studentBillsSummaryResponseSchema.parse(raw);
  },

  listBillPayments: async (billId: string) => {
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/payments`,
      {
        method: "GET",
        cache: "no-store",
        requireAuth: true,
      },
    );
    return studentBillPaymentsResponseSchema.parse(raw);
  },

  listPaymentHistory: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/payment-history", {
      method: "GET",
      requireAuth: true,
    });
    return studentPaymentHistoryResponseSchema.parse(raw);
  },

  listPaymentMethods: async () => {
    const raw = await fetchApi<unknown>("/api/v1/pwa/student/payment-methods", {
      method: "GET",
      requireAuth: true,
    });
    return studentPaymentMethodsResponseSchema.parse(raw);
  },

  createPaymentAttempt: async (billId: string, payload: CreatePaymentAttemptPayload) => {
    const parsed = createPaymentAttemptPayloadSchema.parse(payload);
    const raw = await fetchApi<unknown>(
      `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/payment-attempts`,
      {
        method: "POST",
        body: JSON.stringify({
          amount: parsed.amount,
          payment_method_id: parsed.payment_method_id,
          ...(parsed.external_reference
            ? { external_reference: parsed.external_reference }
            : {}),
        }),
        requireAuth: true,
      },
    );
    return createPaymentAttemptResponseSchema.parse(raw);
  },

  getReceipt: async (billId: string): Promise<StudentBillReceiptResult> => {
    const path = `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/receipt`;
    const response = await fetchAuthenticated(
      path,
      "application/json,application/pdf,image/*,text/html,application/octet-stream,*/*",
    );
    const contentType = response.headers.get("content-type") || "";
    const mimeType = contentType.split(";")[0]?.trim() || "application/octet-stream";

    if (contentType.includes("application/json")) {
      const raw = studentBillReceiptJsonSchema.parse(await response.json());
      return { kind: "json", data: raw.data ?? raw };
    }

    if (contentType.includes("text/html")) {
      return { kind: "html", html: await response.text() };
    }

    const blob = await response.blob();
    if (blob.size === 0) {
      throw new Error("Kwitansi kosong dan tidak dapat ditampilkan.");
    }

    return {
      kind: "file",
      blob,
      mimeType: mimeType || blob.type,
      fileName: resolveDownloadFileName(
        response.headers.get("content-disposition"),
        billId,
        mimeType || blob.type,
      ),
    };
  },

  downloadReceipt: async (billId: string): Promise<StudentBillDownload> => {
    const path = `/api/v1/pwa/student/bills/${encodeURIComponent(billId)}/receipt/download`;
    const response = await fetchAuthenticated(
      path,
      "application/pdf,image/*,text/html,application/json,application/octet-stream,*/*",
    );
    const contentType = response.headers.get("content-type") || "application/octet-stream";
    const mimeType = contentType.split(";")[0]?.trim() || "application/octet-stream";
    const fileName = resolveDownloadFileName(
      response.headers.get("content-disposition"),
      billId,
      mimeType,
    );

    if (contentType.includes("application/json")) {
      const raw = (await response.json()) as Record<string, unknown>;
      const nested = raw.data && typeof raw.data === "object" ? (raw.data as Record<string, unknown>) : raw;
      const nestedUrl = [nested.download_url, nested.url, nested.file_url, raw.download_url, raw.url].find(
        (value) => typeof value === "string" && value.trim(),
      ) as string | undefined;

      if (nestedUrl) {
        const fileResponse = nestedUrl.startsWith("http")
          ? await fetch(nestedUrl, { headers: authHeaders("application/pdf,image/*,application/octet-stream,*/*") })
          : await fetchAuthenticated(nestedUrl.startsWith("/") ? nestedUrl : `/${nestedUrl}`, "application/pdf,image/*,application/octet-stream,*/*");
        if (!fileResponse.ok) {
          throw new Error(await downloadErrorMessage(fileResponse, "Kwitansi gagal diunduh."));
        }
        const blob = await fileResponse.blob();
        if (blob.size === 0) throw new Error("Berkas kwitansi kosong dan tidak dapat diunduh.");
        const nestedType = fileResponse.headers.get("content-type") || blob.type || "application/octet-stream";
        return {
          blob,
          mimeType: nestedType.split(";")[0]?.trim() || blob.type,
          fileName: resolveDownloadFileName(fileResponse.headers.get("content-disposition"), billId, nestedType),
        };
      }

      throw new Error(typeof raw.message === "string" ? raw.message : "Server tidak mengirimkan berkas kwitansi yang valid.");
    }

    const blob = await response.blob();
    if (blob.size === 0) {
      throw new Error("Berkas kwitansi kosong dan tidak dapat diunduh.");
    }

    return {
      blob,
      mimeType: mimeType || blob.type,
      fileName,
    };
  },
};
