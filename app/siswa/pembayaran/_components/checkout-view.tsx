"use client";

import { Banknote, Check, ChevronRight, Landmark } from "lucide-react";
import {
  formatIdr,
  formatPaymentDate,
  getBillPayAmount,
  getBillTitle,
  getPaymentChannelLabel,
  PAYMENT_CHANNELS,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";

interface CheckoutViewProps {
  bill: StudentBill;
  selectedChannel: string;
  isSubmitting: boolean;
  onSelectChannel: (channel: string) => void;
  onSubmit: () => void;
}

export function CheckoutView({
  bill,
  selectedChannel,
  isSubmitting,
  onSelectChannel,
  onSubmit,
}: CheckoutViewProps) {
  const { t, lang } = useTranslation();
  const title = getBillTitle(bill, lang);
  const amount = getBillPayAmount(bill);

  return (
    <div className="animate-in fade-in slide-in-from-right-4 space-y-5 duration-200">
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
        <div className="pointer-events-none absolute top-0 right-0 h-32 w-32 rounded-full bg-sky-500/10 blur-xl" />

        <div className="mb-3.5 flex items-start justify-between border-b border-slate-800 pb-3.5">
          <div>
            <span className="block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {t("student_spp_checkout_detail")}
            </span>
            <h3 className="mt-1 text-sm font-bold text-white">{title}</h3>
            {bill.invoice_number ? (
              <span className="mt-0.5 block text-xs text-slate-400">
                {t("student_spp_invoice")}: {bill.invoice_number}
              </span>
            ) : null}
            <span className="mt-0.5 block text-xs font-medium text-rose-400">
              {t("student_spp_checkout_due").replace(
                "{date}",
                formatPaymentDate(bill.due_date, lang) || "-",
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300">{t("student_spp_checkout_total")}</span>
          <span className="text-xl font-bold text-sky-400 sm:text-2xl">{formatIdr(amount)}</span>
        </div>
      </div>

      <div className="space-y-3">
        <span className="block px-1 text-xs font-medium text-slate-400">
          {t("student_spp_choose_method")}
        </span>

        <div className="space-y-2.5">
          {PAYMENT_CHANNELS.map((method) => {
            const isSelected = selectedChannel === method.id;
            return (
              <button
                key={method.id}
                type="button"
                onClick={() => onSelectChannel(method.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border-2 p-4 transition-all ${
                  isSelected
                    ? "border-sky-500 bg-sky-50/70 shadow-xs"
                    : "border-slate-100 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:border-slate-200"
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-white p-1.5 shadow-xs">
                    {method.id === "cash" ? (
                      <Banknote className="h-5 w-5 text-slate-700" />
                    ) : (
                      <Landmark className="h-5 w-5 text-slate-700" />
                    )}
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-sm font-bold text-slate-800">
                      {lang === "en" ? method.nameEn : method.nameId}
                    </span>
                    <span className="mt-0.5 text-[11px] font-normal text-slate-400">
                      {lang === "en" ? method.descriptionEn : method.descriptionId}
                    </span>
                  </div>
                </div>

                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                    isSelected ? "border-sky-500 bg-sky-500 text-white" : "border-slate-300 bg-slate-50"
                  }`}
                >
                  {isSelected ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting || amount <= 0}
          className="flex w-full cursor-pointer items-center justify-center space-x-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-sky-600 active:scale-98 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <span>
            {isSubmitting
              ? t("student_spp_toast_prepare_payment")
              : `${t("student_spp_continue_with")} ${getPaymentChannelLabel(selectedChannel, lang)}`}
          </span>
          {!isSubmitting ? <ChevronRight className="h-4 w-4" /> : null}
        </button>
      </div>
    </div>
  );
}
