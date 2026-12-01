"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  findCheckoutPaymentMethod,
  getAttemptMethodCode,
  getLatestPendingAttempt,
  getPaymentChannelLabel,
  getPaymentBillId,
  isBillPaymentAttemptRejected,
  getSummaryActiveCount,
  getSummaryOutstanding,
  hasSummaryAmount,
  hasSummaryCount,
  isBillOutstanding,
  isBillPaid,
  isFlowPaid,
  sumOutstandingAmount,
  toCheckoutPaymentMethods,
} from "@/lib/api/payments/payments.catalog";
import { paymentsService } from "@/lib/api/payments/payments.service";
import type {
  StudentBill,
  StudentBillDetail,
  StudentPayment,
  StudentPaymentAttempt,
} from "@/lib/api/payments/payments.schemas";
import {
  paymentQueryKeys,
  useStudentBillPaymentQris,
  useSubmitStudentPaymentAttempt,
  useStartStudentBillPayment,
  useStudentBill,
  useStudentBills,
  useStudentBillsSummary,
  useStudentBillPaymentQris,
  useStudentPaymentHistory,
  useStudentPaymentMethods,
} from "@/lib/api/payments/use-payments";
import { useQueryClient } from "@tanstack/react-query";
import { usePaymentUiStore } from "@/store/payment-ui-store";
import { useTranslation } from "@/store/i18n-store";

function createPaymentIdempotencyKey() {
  const uniquePart =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `student-pay:${uniquePart}`;
}

function requiresNewIdempotencyKey(error: unknown) {
  const data = (error as { data?: { errors?: { retry_requires_new_idempotency_key?: unknown } } })
    ?.data;
  return data?.errors?.retry_requires_new_idempotency_key === true;
}

function paymentAttemptWasRejected(bill?: StudentBillDetail | null) {
  return isBillPaymentAttemptRejected(bill);
}

export function useStudentPaymentPage() {
  const { t, lang } = useTranslation();
  const view = usePaymentUiStore((state) => state.view);
  const activeTab = usePaymentUiStore((state) => state.activeTab);
  const selectedBillId = usePaymentUiStore((state) => state.selectedBillId);
  const selectedChannel = usePaymentUiStore((state) => state.selectedChannel);
  const qrisCheckoutActive = usePaymentUiStore((state) => state.qrisCheckoutActive);
  const lastAttemptId = usePaymentUiStore((state) => state.lastAttemptId);
  const setTab = usePaymentUiStore((state) => state.setTab);
  const openCheckout = usePaymentUiStore((state) => state.openCheckout);
  const openInstruction = usePaymentUiStore((state) => state.openInstruction);
  const openSuccess = usePaymentUiStore((state) => state.openSuccess);
  const resumePendingAttempt = usePaymentUiStore((state) => state.resumePendingAttempt);
  const openReceipt = usePaymentUiStore((state) => state.openReceipt);
  const setChannel = usePaymentUiStore((state) => state.setChannel);
  const showQrisCheckout = usePaymentUiStore((state) => state.showQrisCheckout);
  const hideQrisCheckout = usePaymentUiStore((state) => state.hideQrisCheckout);
  const backFromFlow = usePaymentUiStore((state) => state.backFromFlow);
  const resetFlow = usePaymentUiStore((state) => state.resetFlow);
  const skipCheckout = usePaymentUiStore((state) => state.skipCheckout);
  const queryClient = useQueryClient();
  const [isManualChecking, setIsManualChecking] = useState(false);
  const paymentIdempotencyKeys = useRef<Record<string, string>>({});

  const billsQuery = useStudentBills();
  const summaryQuery = useStudentBillsSummary();
  const historyQuery = useStudentPaymentHistory();
  const methodsQuery = useStudentPaymentMethods();
  const startPayment = useStartStudentBillPayment();
  const submitPaymentAttempt = useSubmitStudentPaymentAttempt();

  const bills = Array.isArray(billsQuery.data) ? billsQuery.data : [];
  const pendingBills = useMemo(() => bills.filter(isBillOutstanding), [bills]);
  const paidBills = useMemo(() => bills.filter(isBillPaid), [bills]);
  const resumeProbeId =
    selectedBillId ||
    (view === "list" && pendingBills.length === 1 ? pendingBills[0]?.id : null);
  const selectedBillQuery = useStudentBill(resumeProbeId, {
    refetchInterval: view === "instruction" ? 5_000 : false,
  });

  const historyFromApi = Array.isArray(historyQuery.data) ? historyQuery.data : [];
  const historyItems = useMemo<StudentPayment[]>(() => {
    if (historyFromApi.length > 0) return historyFromApi;
    return paidBills.map((bill) => ({
      id: bill.id,
      finance_bill_id: bill.id,
      amount_paid: bill.total_paid || bill.amount_due,
      paid_at: bill.issued_at,
      status: bill.status,
      status_code: bill.status_code,
      channel: "transfer",
      invoice_number: bill.invoice_number,
      bill,
    }));
  }, [historyFromApi, paidBills]);

  const paymentMethods = useMemo(
    () => toCheckoutPaymentMethods(Array.isArray(methodsQuery.data) ? methodsQuery.data : []),
    [methodsQuery.data],
  );
  const selectedMethod = findCheckoutPaymentMethod(paymentMethods, selectedChannel);
  const paymentMethodName =
    methodsQuery.data
      ?.find((method) => method.id === selectedMethod?.paymentMethodId)
      ?.name?.trim() ||
    (selectedMethod
      ? lang === "en"
        ? selectedMethod.nameEn
        : selectedMethod.nameId
      : getPaymentChannelLabel(selectedChannel, lang));

  useEffect(() => {
    if (skipCheckout) return;
    if (!selectedMethod || selectedMethod.id === selectedChannel) return;
    setChannel(selectedMethod.id);
  }, [selectedChannel, selectedMethod, setChannel, skipCheckout]);

  const selectedBill =
    selectedBillQuery.data ??
    pendingBills.find((bill) => bill.id === selectedBillId) ??
    paidBills.find((bill) => bill.id === selectedBillId) ??
    null;

  const selectedAttempt = useMemo<StudentPaymentAttempt | null>(() => {
    const attempts = Array.isArray(selectedBillQuery.data?.payment_attempts)
      ? selectedBillQuery.data.payment_attempts
      : [];
    return (
      attempts.find((attempt) => attempt.id === lastAttemptId) ??
      getLatestPendingAttempt(attempts) ??
      attempts.at(-1) ??
      null
    );
  }, [lastAttemptId, selectedBillQuery.data]);

  const isQrisFlow =
    selectedMethod?.kind === "qris" ||
    selectedChannel.trim().toLowerCase() === "qris" ||
    getAttemptMethodCode(selectedAttempt) === "qris";
  const qrisQuery = useStudentBillPaymentQris({
    enabled: view === "instruction" && isQrisFlow,
  });

  const totalDue = hasSummaryAmount(summaryQuery.data)
    ? getSummaryOutstanding(summaryQuery.data)
    : sumOutstandingAmount(pendingBills);
  const activeCount = hasSummaryCount(summaryQuery.data)
    ? getSummaryActiveCount(summaryQuery.data)
    : pendingBills.length;

  const waitingResumeProbe =
    view === "list" &&
    pendingBills.length === 1 &&
    (selectedBillQuery.isPending ||
      selectedBillQuery.isPlaceholderData ||
      Boolean(getLatestPendingAttempt(selectedBillQuery.data?.payment_attempts)));
  const isListLoading = billsQuery.isPending || summaryQuery.isPending || waitingResumeProbe;
  const isListError = billsQuery.isError && !billsQuery.data;

  const resumeAttempt = (billId: string, attempt: StudentPaymentAttempt) => {
    resumePendingAttempt({
      billId,
      attemptId: attempt.id,
      channel: getAttemptMethodCode(attempt) || "qris",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (view !== "list" || activeTab !== "tagihan") return;
    if (pendingBills.length !== 1) return;
    if (selectedBillQuery.isPlaceholderData || !selectedBillQuery.isSuccess) return;

    const bill = pendingBills[0];
    const attempt = getLatestPendingAttempt(selectedBillQuery.data?.payment_attempts);
    if (!bill || !attempt) return;
    resumeAttempt(bill.id, attempt);
  }, [
    activeTab,
    pendingBills,
    selectedBillQuery.data,
    selectedBillQuery.isPlaceholderData,
    selectedBillQuery.isSuccess,
    view,
  ]);

  const finishPaid = useCallback(() => {
    openSuccess();
    window.scrollTo({ top: 0, behavior: "smooth" });
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.list });
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.summary });
    void queryClient.invalidateQueries({ queryKey: paymentQueryKeys.history });
  }, [openSuccess, queryClient]);

  useEffect(() => {
    if (view !== "instruction") return;
    if (!isFlowPaid(selectedBillQuery.data, selectedAttempt)) return;
    finishPaid();
  }, [finishPaid, selectedAttempt, selectedBillQuery.data, view]);

  const startPay = async (bill: StudentBill) => {
    let detail =
      queryClient.getQueryData<StudentBillDetail>(paymentQueryKeys.detail(bill.id)) ?? null;

    if (!getLatestPendingAttempt(detail?.payment_attempts)) {
      try {
        const response = await paymentsService.getBill(bill.id);
        detail = response.data ?? null;
        if (detail) queryClient.setQueryData(paymentQueryKeys.detail(bill.id), detail);
      } catch {
        detail = null;
      }
    }

    const pendingAttempt = getLatestPendingAttempt(detail?.payment_attempts);
    if (pendingAttempt) {
      resumeAttempt(bill.id, pendingAttempt);
      return;
    }

    openCheckout(bill.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitPayment = async (proofImage?: File | null) => {
    if (!selectedBill) return;

    if (selectedMethod?.kind === "qris" && !proofImage) {
      toast.error(t("student_spp_qris_proof_required"));
      return;
    }

    const existingAttempt = getLatestPendingAttempt(selectedBillQuery.data?.payment_attempts);
    if (existingAttempt) {
      resumeAttempt(selectedBill.id, existingAttempt);
      return;
    }

    if (selectedMethod?.kind === "qris") {
      openInstruction();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (selectedMethod?.kind !== "va") {
      toast.error(t("student_spp_method_unavailable"));
      return;
    }

    const idempotencyKey =
      paymentIdempotencyKeys.current[selectedBill.id] ?? createPaymentIdempotencyKey();
    paymentIdempotencyKeys.current[selectedBill.id] = idempotencyKey;

    try {
      const response = await startPayment.mutateAsync({
        billId: selectedBill.id,
        idempotencyKey,
      });
      const started = response.data ?? null;
      const refreshed = await selectedBillQuery.refetch();
      const latestBill = refreshed.data;

      if (started) {
        const currentBill =
          latestBill ??
          queryClient.getQueryData<StudentBillDetail>(paymentQueryKeys.detail(selectedBill.id)) ??
          ({ ...selectedBill, payments: [], payment_attempts: [] } as StudentBillDetail);
        queryClient.setQueryData<StudentBillDetail>(paymentQueryKeys.detail(selectedBill.id), {
          ...currentBill,
          payment_status: started.payment_status ?? currentBill.payment_status,
          virtual_account: started.virtual_account ?? currentBill.virtual_account ?? null,
        });
      }

      if (isFlowPaid(latestBill) || started?.payment_status === "paid") {
        finishPaid();
        return;
      }

      if (started?.payment_status === "rejected") {
        delete paymentIdempotencyKeys.current[selectedBill.id];
        toast.error(response.message || t("student_spp_toast_confirm_error"));
        return;
      }

      const paymentStatus = started?.payment_status ?? latestBill?.payment_status;
      if (
        !paymentStatus ||
        !["active", "processing", "unknown", "review_required"].includes(paymentStatus)
      ) {
        toast.error(response.message || t("student_spp_toast_confirm_error"));
        return;
      }

      toast.success(t("student_spp_toast_btn_va_pending_title"), {
        description: t("student_spp_toast_btn_va_pending_desc"),
        duration: 2500,
      });
      openInstruction(getLatestPendingAttempt(latestBill?.payment_attempts)?.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      if (requiresNewIdempotencyKey(error)) {
        delete paymentIdempotencyKeys.current[selectedBill.id];
      }
      const refreshed = await selectedBillQuery.refetch();
      const pendingAttempt = getLatestPendingAttempt(refreshed.data?.payment_attempts);
      if (pendingAttempt) {
        resumeAttempt(selectedBill.id, pendingAttempt);
        return;
      }
      if (paymentAttemptWasRejected(refreshed.data)) {
        delete paymentIdempotencyKeys.current[selectedBill.id];
      }
      toast.error(error instanceof Error ? error.message : t("student_spp_toast_confirm_error"));
    }
  };

  const submitQrisPayment = async (amount: number, proofImage: File | null) => {
    if (!selectedBill) return false;

    const existingAttempt = getLatestPendingAttempt(selectedBillQuery.data?.payment_attempts);
    if (existingAttempt) {
      resumeAttempt(selectedBill.id, existingAttempt);
      return false;
    }

    const paymentMethodId = selectedMethod?.kind === "qris" ? selectedMethod.paymentMethodId : "";
    if (!paymentMethodId) {
      toast.error(t("student_spp_method_unavailable"));
      return false;
    }

    if (!proofImage) {
      toast.error(t("student_spp_qris_proof_required"));
      return false;
    }

    const outstanding = Number(selectedBill.outstanding_amount);
    if (!Number.isInteger(amount) || amount <= 0 || amount > outstanding) {
      toast.error(t("student_spp_qris_invalid_amount"));
      return false;
    }

    if (!qrisQuery.data) {
      toast.error(t("student_spp_qris_unavailable"));
      return false;
    }

    const formData = new FormData();
    formData.set("amount", String(amount));
    formData.set("payment_method_id", paymentMethodId);
    formData.set("proof_image", proofImage);

    try {
      const response = await submitPaymentAttempt.mutateAsync({
        billId: selectedBill.id,
        formData,
      });
      const refreshed = await selectedBillQuery.refetch();
      const attemptId =
        response.data?.id ?? getLatestPendingAttempt(refreshed.data?.payment_attempts)?.id;

      openInstruction(attemptId);
      toast.success(response.message || t("student_spp_qris_submitted"));
      return true;
    } catch (error) {
      const refreshed = await selectedBillQuery.refetch();
      const pendingAttempt = getLatestPendingAttempt(refreshed.data?.payment_attempts);
      if (pendingAttempt) {
        resumeAttempt(selectedBill.id, pendingAttempt);
        return false;
      }
      toast.error(error instanceof Error ? error.message : t("student_spp_toast_confirm_error"));
      return false;
    }
  };

  const refreshSelectedBill = async () => {
    setIsManualChecking(true);
    try {
      const result = await selectedBillQuery.refetch();
      const bill = result.data;
      if (isFlowPaid(bill, selectedAttempt)) {
        finishPaid();
      }
    } finally {
      setIsManualChecking(false);
    }
  };

  const openHistoryReceipt = (payment: StudentPayment) => {
    const billId = getPaymentBillId(payment);
    if (!billId) {
      toast.error(t("student_spp_receipt_error"));
      return;
    }
    openReceipt(billId);
  };

  return {
    t,
    lang,
    view,
    activeTab,
    setTab,
    selectedBill,
    hasSelectedBillId: Boolean(selectedBillId),
    isSelectedBillLoading: Boolean(selectedBillId) && selectedBillQuery.isPending,
    isSelectedBillError: Boolean(selectedBillId) && selectedBillQuery.isError,
    retrySelectedBill: () => void selectedBillQuery.refetch(),
    selectedChannel,
    paymentMethodName,
    paymentMethods,
    billPaymentQris: billPaymentQrisQuery.data?.photo_qris ?? null,
    isBillPaymentQrisLoading: billPaymentQrisQuery.isFetching,
    isBillPaymentQrisError: billPaymentQrisQuery.isError,
    retryBillPaymentQris: () => void billPaymentQrisQuery.refetch(),
    setChannel,
    showQrisCheckout,
    hideQrisCheckout,
    pendingBills,
    historyItems,
    totalDue,
    activeCount,
    isListLoading,
    isListError,
    retryList: () => {
      void billsQuery.refetch();
      void summaryQuery.refetch();
      void historyQuery.refetch();
      void methodsQuery.refetch();
    },
    isHistoryLoading: historyQuery.isPending && historyFromApi.length === 0 && paidBills.length === 0,
    isSubmitting: startPayment.isPending || submitPaymentAttempt.isPending,
    isSubmittingQris: submitPaymentAttempt.isPending,
    isCheckingStatus: isManualChecking,
    startPay,
    submitPayment,
    refreshSelectedBill,
    submitQrisPayment,
    qrisImage: qrisQuery.data ?? null,
    isQrisImageLoading: qrisQuery.isPending,
    refreshQrisImage: () => void qrisQuery.refetch(),
    openHistoryReceipt,
    backFromFlow,
    resetFlow,
    skipCheckout,
    selectedAttempt,
  };
}
