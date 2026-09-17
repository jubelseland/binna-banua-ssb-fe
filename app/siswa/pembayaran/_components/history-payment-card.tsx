"use client";

import { CheckCircle2, ChevronRight } from "lucide-react";
import {
  formatIdr,
  formatPaymentDate,
  getPaymentAmount,
  getPaymentBillId,
  getPaymentChannelLabel,
  getPaymentPaidAt,
  getPaymentTitle,
} from "@/lib/api/payments/payments.catalog";
import type { StudentPayment } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";

interface HistoryPaymentCardProps {
  payment: StudentPayment;
  onOpenReceipt?: (payment: StudentPayment) => void;
}

export function HistoryPaymentCard({ payment, onOpenReceipt }: HistoryPaymentCardProps) {
  const { t, lang } = useTranslation();
  const canOpenNota = Boolean(getPaymentBillId(payment));

  return (
    <button
      type="button"
      onClick={() => canOpenNota && onOpenReceipt?.(payment)}
      disabled={!canOpenNota}
      className="group flex w-full items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 text-left shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all hover:border-slate-200 disabled:cursor-default sm:p-5"
    >
      <div className="flex flex-1 items-center space-x-3.5 pr-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-xs">
          <CheckCircle2 className="h-6 w-6 text-emerald-500" aria-hidden />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-bold text-slate-800">{getPaymentTitle(payment, lang)}</span>
          <span className="mt-0.5 text-[11px] font-normal text-slate-400">
            {t("student_spp_paid_on")}{" "}
            <span className="font-medium text-slate-600">
              {formatPaymentDate(getPaymentPaidAt(payment), lang) || "-"}
            </span>{" "}
            •{" "}
            <span className="font-medium text-emerald-600">
              {getPaymentChannelLabel(payment.channel || payment.method, lang)}
            </span>
          </span>
        </div>
      </div>

      <div className="flex flex-col items-end">
        <span className="text-sm font-bold text-slate-900">{formatIdr(getPaymentAmount(payment))}</span>
        <span className="mt-1 inline-flex items-center rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
          {t("student_spp_paid")}
          {canOpenNota ? <ChevronRight className="ml-0.5 h-3 w-3" /> : null}
        </span>
      </div>
    </button>
  );
}
