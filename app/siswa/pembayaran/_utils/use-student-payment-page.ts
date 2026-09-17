"use client";

import { useEffect, useMemo } from "react";
import { toast } from "sonner";
import {
  findCheckoutPaymentMethod,
  getBillPayAmount,
  getBillTitle,
  getPaymentBillId,
  getSummaryActiveCount,
  getSummaryOutstanding,
  hasSummaryAmount,
  hasSummaryCount,
  isAttemptPaid,
  isBillOutstanding,
  isBillPaid,
  sumOutstandingAmount,
  toCheckoutPaymentMethods,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill, StudentPayment, StudentPaymentAttempt } from "@/lib/api/payments/payments.schemas";
import {
  useCreateBillPaymentAttempt,
  useStudentBill,
  useStudentBills,
  useStudentBillsSummary,
  useStudentPaymentHistory,
  useStudentPaymentMethods,
} from "@/lib/api/payments/use-payments";
import { usePaymentUiStore } from "@/store/payment-ui-store";
import { useTranslation } from "@/store/i18n-store";

export function useStudentPaymentPage() {
  const { t, lang } = useTranslation();
  const view = usePaymentUiStore((state) => state.view);
  const activeTab = usePaymentUiStore((state) => state.activeTab);
  const selectedBillId = usePaymentUiStore((state) => state.selectedBillId);
  const selectedChannel = usePaymentUiStore((state) => state.selectedChannel);
  const lastAttemptId = usePaymentUiStore((state) => state.lastAttemptId);
  const setTab = usePaymentUiStore((state) => state.setTab);
  const openCheckout = usePaymentUiStore((state) => state.openCheckout);
  const openInstruction = usePaymentUiStore((state) => state.openInstruction);
  const openReceipt = usePaymentUiStore((state) => state.openReceipt);
  const setChannel = usePaymentUiStore((state) => state.setChannel);
  const backFromFlow = usePaymentUiStore((state) => state.backFromFlow);
  const showHistory = usePaymentUiStore((state) => state.showHistory);

  const billsQuery = useStudentBills();
  const summaryQuery = useStudentBillsSummary();
  const historyQuery = useStudentPaymentHistory();
  const methodsQuery = useStudentPaymentMethods();
  const createAttempt = useCreateBillPaymentAttempt();
  const selectedBillQuery = useStudentBill(selectedBillId, {
    refetchInterval: view === "instruction" ? 5_000 : false,
  });

  const bills = Array.isArray(billsQuery.data) ? billsQuery.data : [];
  const pendingBills = useMemo(() => bills.filter(isBillOutstanding), [bills]);
  const paidBills = useMemo(() => bills.filter(isBillPaid), [bills]);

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

  useEffect(() => {
    if (!selectedMethod || selectedMethod.id === selectedChannel) return;
    setChannel(selectedMethod.id);
  }, [selectedChannel, selectedMethod, setChannel]);

  const selectedBill = selectedBillQuery.data ?? pendingBills.find((bill) => bill.id === selectedBillId) ?? null;

  const selectedAttempt = useMemo<StudentPaymentAttempt | null>(() => {
    const attempts = Array.isArray(selectedBillQuery.data?.payment_attempts)
      ? selectedBillQuery.data.payment_attempts
      : [];
    return attempts.find((attempt) => attempt.id === lastAttemptId) ?? attempts.at(-1) ?? null;
  }, [lastAttemptId, selectedBillQuery.data]);

  const totalDue = hasSummaryAmount(summaryQuery.data)
    ? getSummaryOutstanding(summaryQuery.data)
    : sumOutstandingAmount(pendingBills);
  const activeCount = hasSummaryCount(summaryQuery.data)
    ? getSummaryActiveCount(summaryQuery.data)
    : pendingBills.length;

  const isListLoading = billsQuery.isPending || summaryQuery.isPending;
  const isListError = billsQuery.isError && !billsQuery.data;

  const startPay = (bill: StudentBill) => {
    openCheckout(bill.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitPayment = async () => {
    if (!selectedBill) return;

    const amount = getBillPayAmount(selectedBill);
    if (amount <= 0) {
      toast.error(t("student_spp_toast_confirm_error"));
      return;
    }

    const paymentMethodId = selectedMethod?.paymentMethodId;
    if (!paymentMethodId) {
      toast.error(t("student_spp_toast_confirm_error"));
      return;
    }

    try {
      const response = await createAttempt.mutateAsync({
        billId: selectedBill.id,
        payload: {
          amount,
          payment_method_id: paymentMethodId,
        },
      });
      const attempt = response.data ?? null;
      const title = getBillTitle(selectedBill, lang);
      const refreshed = await selectedBillQuery.refetch();
      const latestBill = refreshed.data;

      if (isAttemptPaid(attempt) || (latestBill && !isBillOutstanding(latestBill))) {
        toast.success(t("student_spp_toast_success_title"), {
          description: t("student_spp_toast_success_desc").replace("{title}", title),
          duration: 3500,
        });
        showHistory();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      toast.success(t("student_spp_toast_pending_title"), {
        description: t("student_spp_toast_pending_desc"),
        duration: 2500,
      });
      openInstruction(attempt?.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error(t("student_spp_toast_confirm_error"));
    }
  };

  const refreshSelectedBill = async () => {
    const result = await selectedBillQuery.refetch();
    const bill = result.data;
    if (bill && !isBillOutstanding(bill)) {
      toast.success(t("student_spp_toast_success_title"), {
        description: t("student_spp_toast_success_desc").replace(
          "{title}",
          getBillTitle(bill, lang),
        ),
      });
      showHistory();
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
    selectedChannel,
    paymentMethods,
    setChannel,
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
    isSubmitting: createAttempt.isPending,
    isCheckingStatus: selectedBillQuery.isFetching && view === "instruction",
    startPay,
    submitPayment,
    refreshSelectedBill,
    openHistoryReceipt,
    backFromFlow,
    selectedAttempt,
  };
}
