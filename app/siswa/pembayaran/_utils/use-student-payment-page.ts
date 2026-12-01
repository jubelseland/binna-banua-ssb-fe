"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  findCheckoutPaymentMethod,
  getAttemptMethodCode,
  getLatestPaymentAttempt,
  getLatestPendingAttempt,
  getPaymentChannelLabel,
  getPaymentBillId,
  isBillPaymentAttemptRejected,
  isBillCancelled,
  getSummaryActiveCount,
  getSummaryOutstanding,
  hasSummaryAmount,
  hasSummaryCount,
  isBillOutstanding,
  isBillPaid,
  isAttemptPending,
  isAttemptRejected,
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

function createLocalPaymentAttemptId() {
  const uniquePart =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `local-payment-attempt:${uniquePart}`;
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
  const [optimisticSubmission, setOptimisticSubmission] = useState<{
    attempt: StudentPaymentAttempt;
    previousAttemptIds: string[];
    serverAttemptId: string | null;
  } | null>(null);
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
  const cancelledBills = useMemo(() => bills.filter(isBillCancelled), [bills]);
  const resumeProbeId =
    selectedBillId ||
    (view === "list" && pendingBills.length === 1 ? pendingBills[0]?.id : null);
  const selectedBillQuery = useStudentBill(resumeProbeId, {
    refetchInterval: view === "instruction" ? 5_000 : false,
  });

  const historyFromApi = Array.isArray(historyQuery.data) ? historyQuery.data : [];
  const historyItems = useMemo<StudentPayment[]>(() => {
    const cancelledBillIds = new Set(cancelledBills.map((bill) => bill.id));
    const apiHistory = historyFromApi.filter(
      (payment) => !cancelledBillIds.has(getPaymentBillId(payment) || ""),
    );
    const existingBillIds = new Set(apiHistory.map((payment) => getPaymentBillId(payment)));
    const cancelledHistory = cancelledBills
      .filter((bill) => !existingBillIds.has(bill.id))
      .map((bill) => ({
        id: bill.id,
        finance_bill_id: bill.id,
        amount: bill.amount_due || bill.original_amount,
        paid_at: bill.issued_at,
        status: bill.status,
        status_code: "cancelled",
        channel: null,
        invoice_number: bill.invoice_number,
        bill,
      }));

    if (historyFromApi.length > 0) return [...apiHistory, ...cancelledHistory];
    const paidHistory = paidBills.map((bill) => ({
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
    return [...paidHistory, ...cancelledHistory];
  }, [cancelledBills, historyFromApi, paidBills]);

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
    const matchingAttempt = attempts.find((attempt) => attempt.id === lastAttemptId);
    if (matchingAttempt) {
      return matchingAttempt;
    }

    const optimisticAttempt = optimisticSubmission?.attempt;
    if (optimisticSubmission && optimisticAttempt?.id === lastAttemptId) {
      const submittedAttempt = optimisticSubmission.serverAttemptId
        ? attempts.find((attempt) => attempt.id === optimisticSubmission.serverAttemptId)
        : [...attempts]
            .reverse()
            .find((attempt) => !optimisticSubmission.previousAttemptIds.includes(attempt.id));

      // A successful 201 is pending by contract. Keep it while the detail is
      // stale, then prefer the matching server attempt as soon as it appears.
      return submittedAttempt ?? optimisticAttempt;
    }
    return (
      getLatestPendingAttempt(attempts, selectedBillQuery.data?.payment_attempt_status) ??
      getLatestPaymentAttempt(attempts, selectedBillQuery.data?.payment_attempt_status) ??
      null
    );
  }, [lastAttemptId, optimisticSubmission, selectedBillQuery.data]);

  const isQrisFlow =
    selectedMethod?.kind === "qris" ||
    selectedChannel.trim().toLowerCase() === "qris" ||
    getAttemptMethodCode(selectedAttempt) === "qris";
  const qrisQuery = useStudentBillPaymentQris({
    enabled: isQrisFlow && (view === "checkout" || view === "instruction"),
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
    const paymentMethod = paymentMethods.find(
      (method) => method.paymentMethodId === attempt.payment_method_id,
    );
    resumePendingAttempt({
      billId,
      attemptId: attempt.id,
      channel: paymentMethod?.kind || getAttemptMethodCode(attempt) || "qris",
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

    try {
      const response = await paymentsService.getBill(bill.id);
      detail = response.data ?? null;
      if (detail) queryClient.setQueryData(paymentQueryKeys.detail(bill.id), detail);
    } catch {
      // Keep the cached attempt when a fresh detail request is unavailable.
    }

    const latestAttempt = getLatestPaymentAttempt(
      detail?.payment_attempts,
      detail?.payment_attempt_status,
    );
    if (latestAttempt && (isAttemptPending(latestAttempt) || isAttemptRejected(latestAttempt))) {
      resumeAttempt(bill.id, latestAttempt);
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
      const previousAttemptIds = (
        selectedBillQuery.data?.payment_attempts ?? []
      ).map((attempt) => attempt.id);
      const response = await submitPaymentAttempt.mutateAsync({
        billId: selectedBill.id,
        formData,
      });
      const responseAttempt = response.data;
      const responseAttemptId = responseAttempt?.id;
      const attemptId =
        responseAttemptId && !previousAttemptIds.includes(responseAttemptId)
          ? responseAttemptId
          : createLocalPaymentAttemptId();
      const submittedAttempt: StudentPaymentAttempt = {
        ...(responseAttempt ?? {}),
        id: attemptId,
        status: "pending",
        status_code: "pending",
        rejection_reason: null,
        channel: responseAttempt?.channel || "qris",
      };
      setOptimisticSubmission({
        attempt: submittedAttempt,
        previousAttemptIds,
        serverAttemptId:
          responseAttemptId && !previousAttemptIds.includes(responseAttemptId)
            ? responseAttemptId
            : null,
      });
      setChannel("qris");
      openInstruction(attemptId);
      window.scrollTo({ top: 0, behavior: "smooth" });

      void selectedBillQuery.refetch();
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
      const attempts = bill?.payment_attempts ?? [];
      const submittedAttempt = optimisticSubmission
        ? optimisticSubmission.serverAttemptId
          ? attempts.find((attempt) => attempt.id === optimisticSubmission.serverAttemptId)
          : [...attempts].reverse().find(
              (attempt) => !optimisticSubmission.previousAttemptIds.includes(attempt.id),
            )
        : null;

      if (!result.isError && submittedAttempt) {
        openInstruction(submittedAttempt.id);
        setOptimisticSubmission(null);
        if (isFlowPaid(bill, submittedAttempt)) finishPaid();
      } else if (!result.isError && !optimisticSubmission && isFlowPaid(bill, selectedAttempt)) {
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
    qrisCheckoutActive,
    hasSelectedBillId: Boolean(selectedBillId),
    isSelectedBillLoading: Boolean(selectedBillId) && selectedBillQuery.isPending,
    isSelectedBillError: Boolean(selectedBillId) && selectedBillQuery.isError,
    retrySelectedBill: () => void selectedBillQuery.refetch(),
    selectedChannel,
    paymentMethodName,
    paymentMethods,
    billPaymentQris: qrisQuery.data ?? null,
    isBillPaymentQrisLoading: qrisQuery.isLoading,
    isBillPaymentQrisError: qrisQuery.isError && !qrisQuery.data,
    retryBillPaymentQris: () => void qrisQuery.refetch(),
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
