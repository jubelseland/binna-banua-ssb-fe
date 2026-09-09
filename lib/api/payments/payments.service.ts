import { fetchApi } from "@/lib/api/core/api";
import { confirmMockPayment, getMockStudentPayments } from "./payments.mock";
import type {
  ConfirmPaymentPayload,
  ConfirmPaymentResponse,
  StudentPayments,
  StudentPaymentsResponse,
} from "./payments.schemas";

/**
 * Flip this flag when backend payment endpoints are live.
 * Expected contract:
 *   GET  /api/v1/pwa/student/payments
 *   POST /api/v1/pwa/student/payments/:id/confirm  { method_id }
 */
const PAYMENT_API_ENABLED = false;

function asPayments(data: StudentPayments, message = "OK"): StudentPaymentsResponse {
  return { success: true, message, data };
}

function asConfirm(data: ConfirmPaymentResponse["data"], message = "OK"): ConfirmPaymentResponse {
  return { success: true, message, data };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

export const paymentsService = {
  listMine: async () => {
    if (!PAYMENT_API_ENABLED) {
      return wait(asPayments(getMockStudentPayments()));
    }

    return fetchApi<StudentPaymentsResponse>("/api/v1/pwa/student/payments", {
      method: "GET",
      requireAuth: true,
    });
  },

  confirm: async (billId: string, payload: ConfirmPaymentPayload) => {
    if (!PAYMENT_API_ENABLED) {
      return wait(asConfirm(confirmMockPayment(billId, payload.method_id), "Pembayaran dikonfirmasi."));
    }

    return fetchApi<ConfirmPaymentResponse>(`/api/v1/pwa/student/payments/${billId}/confirm`, {
      method: "POST",
      body: JSON.stringify(payload),
      requireAuth: true,
    });
  },
};
