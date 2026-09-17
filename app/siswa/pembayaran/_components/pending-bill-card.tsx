"use client";

import { AlertTriangle, ChevronRight, Trophy, Wallet } from "lucide-react";
import {
  formatIdr,
  formatPaymentDate,
  getBillIconKind,
  getBillIconTone,
  getBillPayAmount,
  getBillTitle,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";

function PendingBillIcon({ bill }: { bill: StudentBill }) {
  const kind = getBillIconKind(bill);
  const className = "h-6 w-6";

  if (kind === "urgent") return <AlertTriangle className={className} aria-hidden />;
  if (kind === "event") return <Trophy className={className} aria-hidden />;
  return <Wallet className={className} aria-hidden />;
}

interface PendingBillCardProps {
  bill: StudentBill;
  onPay: (bill: StudentBill) => void;
}

export function PendingBillCard({ bill, onPay }: PendingBillCardProps) {
  const { t, lang } = useTranslation();
  const title = getBillTitle(bill, lang);
  const typeName = bill.bill_type?.name;

  return (
    <div className="group flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all hover:border-slate-200 sm:p-5">
      <div className="flex flex-1 items-center space-x-3.5 pr-3">
        <div
          className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border shadow-xs ${getBillIconTone(bill)}`}
        >
          <PendingBillIcon bill={bill} />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-bold text-slate-800 transition-colors group-hover:text-sky-600">
            {title}
          </span>
          <span className="mt-0.5 text-[11px] font-normal text-slate-400">
            {typeName ? `${typeName} • ` : ""}
            {t("student_spp_due_prefix")}{" "}
            <span className="font-medium text-rose-500">
              {formatPaymentDate(bill.due_date, lang) || "-"}
            </span>
          </span>
          <span className="mt-1 block text-sm font-bold text-slate-900 sm:text-base">
            {formatIdr(getBillPayAmount(bill))}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onPay(bill)}
        className="flex flex-shrink-0 cursor-pointer items-center space-x-1 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-sky-600 active:scale-95 sm:text-sm"
      >
        <span>{t("student_spp_pay")}</span>
        <ChevronRight className="h-3.5 w-3.5 opacity-70" />
      </button>
    </div>
  );
}
