import React from "react";
import { AlertTriangle, CheckCircle2, ChevronRight, Trophy, Wallet } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import {
  formatIdr,
  formatPaymentDate,
  getBillIconKind,
  getBillIconTone,
} from "@/lib/api/payments/payments.catalog";
import type { PaymentBill, PaymentHistoryItem } from "@/lib/api/payments/payments.schemas";

interface SppCardProps {
  variant: "pending" | "history";
  bill?: PaymentBill;
  historyBill?: PaymentHistoryItem;
  onPay?: (bill: PaymentBill) => void;
}

function PendingBillIcon({ bill }: { bill: PaymentBill }) {
  const kind = getBillIconKind(bill);
  const className = "w-6 h-6";

  if (kind === "urgent") {
    return <AlertTriangle className={className} aria-hidden />;
  }
  if (kind === "event") {
    return <Trophy className={className} aria-hidden />;
  }
  return <Wallet className={className} aria-hidden />;
}

export function SppCard({ variant, bill, historyBill, onPay }: SppCardProps) {
  const { t, lang } = useTranslation();

  if (variant === "pending" && bill) {
    return (
      <div className="bg-white border border-slate-100 hover:border-slate-200 p-4 sm:p-5 rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex items-center justify-between transition-all group">
        <div className="flex items-center space-x-3.5 flex-1 pr-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-xs border ${getBillIconTone(bill)}`}
          >
            <PendingBillIcon bill={bill} />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-800 group-hover:text-sky-600 transition-colors">
              {bill.title}
            </span>
            <span className="text-[11px] font-normal text-slate-400 mt-0.5">
              {t("student_spp_due_prefix")}{" "}
              <span className="text-rose-500 font-medium">{formatPaymentDate(bill.due_date, lang)}</span>
            </span>
            <span className="text-sm sm:text-base font-bold text-slate-900 mt-1 block">
              {formatIdr(bill.amount)}
            </span>
          </div>
        </div>

        <button
          onClick={() => onPay?.(bill)}
          className="bg-slate-900 hover:bg-sky-600 active:scale-95 text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-xl shadow-xs flex items-center space-x-1 transition-all flex-shrink-0 cursor-pointer"
        >
          <span>{t("student_spp_pay")}</span>
          <ChevronRight className="w-3.5 h-3.5 opacity-70" />
        </button>
      </div>
    );
  }

  if (variant === "history" && historyBill) {
    return (
      <div className="bg-white border border-slate-100 p-4 sm:p-5 rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex items-center justify-between transition-all group">
        <div className="flex items-center space-x-3.5 flex-1 pr-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center flex-shrink-0 shadow-xs">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" aria-hidden />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-800">
              {historyBill.title}
            </span>
            <span className="text-[11px] text-slate-400 font-normal mt-0.5">
              {t("student_spp_paid_on")}{" "}
              <span className="text-slate-600 font-medium">
                {formatPaymentDate(historyBill.paid_at, lang)}
              </span>{" "}
              • <span className="text-emerald-600 font-medium">{historyBill.method}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end">
          <span className="text-sm font-bold text-slate-900">
            {formatIdr(historyBill.amount)}
          </span>
          <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full mt-1 border border-emerald-100">
            {t("student_spp_paid")}
          </span>
        </div>
      </div>
    );
  }

  return null;
}
