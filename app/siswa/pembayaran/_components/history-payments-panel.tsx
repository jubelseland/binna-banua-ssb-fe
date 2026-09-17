"use client";

import type { StudentPayment } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";
import { HistoryPaymentCard } from "./history-payment-card";
import { PaymentListSkeleton } from "./payment-list-skeleton";

interface HistoryPaymentsPanelProps {
  isLoading: boolean;
  items: StudentPayment[];
  onOpenReceipt: (payment: StudentPayment) => void;
}

export function HistoryPaymentsPanel({
  isLoading,
  items,
  onOpenReceipt,
}: HistoryPaymentsPanelProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return <PaymentListSkeleton />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1 text-xs font-medium text-slate-400">
        <span>{t("student_spp_history_title")}</span>
        <span>{t("student_spp_history_total").replace("{count}", items.length.toString())}</span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-xs">
          <p className="text-sm font-semibold text-slate-700">{t("student_spp_history_empty_title")}</p>
          <p className="mt-1 text-xs text-slate-400">{t("student_spp_history_empty_desc")}</p>
        </div>
      ) : (
        items.map((item) => (
          <HistoryPaymentCard key={item.id} payment={item} onOpenReceipt={onOpenReceipt} />
        ))
      )}
    </div>
  );
}
