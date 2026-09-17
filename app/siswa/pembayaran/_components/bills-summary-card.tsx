"use client";

import { AlertCircle, CreditCard, Sparkles } from "lucide-react";
import { formatIdr } from "@/lib/api/payments/payments.catalog";
import { useTranslation } from "@/store/i18n-store";

interface BillsSummaryCardProps {
  totalDue: number;
  activeCount: number;
}

export function BillsSummaryCard({ totalDue, activeCount }: BillsSummaryCardProps) {
  const { t } = useTranslation();

  return (
    <div className="relative w-full overflow-hidden rounded-[24px] bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 p-6 text-white shadow-sm transition-all duration-200">
      <div className="pointer-events-none absolute right-[-20px] bottom-[-20px] -rotate-12 opacity-15">
        <CreditCard className="h-48 w-48 text-white" />
      </div>
      <div className="pointer-events-none absolute -top-10 -left-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />

      <div className="relative z-10 flex flex-col items-start justify-between">
        <div className="mb-3 inline-flex items-center space-x-1.5 rounded-full border border-white/20 bg-white/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
          <Sparkles className="h-3.5 w-3.5 animate-spin-slow text-yellow-200" />
          <span>{t("student_spp_total_to_pay")}</span>
        </div>

        <div className="mb-4 text-2xl font-bold tracking-tight drop-shadow sm:text-3xl">
          {formatIdr(totalDue)}
        </div>

        <div className="flex w-full items-center space-x-2">
          <span className="flex items-center space-x-1.5 rounded-xl border border-rose-400/30 bg-rose-950/40 px-3 py-1.5 text-xs font-medium text-rose-100 shadow-xs">
            <AlertCircle className="h-4 w-4 flex-shrink-0 text-yellow-300" />
            <span>
              {activeCount} {t("student_spp_active_bills")}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
