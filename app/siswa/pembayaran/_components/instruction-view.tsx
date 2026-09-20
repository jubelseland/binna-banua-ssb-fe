"use client";

import { useState } from "react";
import { Banknote, Check, Copy, CreditCard, Landmark, Loader2, QrCode, ShieldCheck, Zap } from "lucide-react";
import { toast } from "sonner";
import { STATIC_QRIS_SRC } from "@/lib/api/marketplace/marketplace.catalog";
import {
  formatIdr,
  formatVaNumber,
  getAttemptMethodCode,
  getAttemptQrisSrc,
  getAttemptVaNumber,
  getBillPayAmount,
  getBillTitle,
  getPaymentChannelLabel,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill, StudentPaymentAttempt } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";

interface InstructionViewProps {
  bill: StudentBill;
  attempt: StudentPaymentAttempt | null;
  selectedChannel?: string;
  isCheckingStatus: boolean;
  onCheckStatus: () => void;
}

function resolveUiMethod(selectedChannel?: string, attemptChannel?: string | null, hasQris?: boolean) {
  const selected = String(selectedChannel || "").trim().toLowerCase();
  if (
    selected === "qris" ||
    selected === "va" ||
    selected === "cash" ||
    selected === "transfer" ||
    selected === "credit_card" ||
    selected === "cc" ||
    selected === "card"
  ) {
    if (selected === "cc" || selected === "card") return "credit_card";
    return selected;
  }
  const channel = String(attemptChannel || "").trim().toLowerCase();
  if (channel === "cash") return "cash";
  if (channel === "qris") return "qris";
  if (hasQris) return "qris";
  if (channel === "credit_card" || channel === "cc" || /credit|kredit/.test(channel)) return "credit_card";
  if (channel === "transfer") return "transfer";
  return "va";
}

export function InstructionView({
  bill,
  attempt,
  selectedChannel,
  isCheckingStatus,
  onCheckStatus,
}: InstructionViewProps) {
  const { t, lang } = useTranslation();
  const [copied, setCopied] = useState(false);
  const title = getBillTitle(bill, lang);
  const amount = getBillPayAmount(bill);
  const animatedAmount = useCountUp(amount, undefined, bill.id);
  const vaNumber = getAttemptVaNumber(attempt);
  const qrisSrc = getAttemptQrisSrc(attempt);
  const uiMethod = resolveUiMethod(
    selectedChannel || getAttemptMethodCode(attempt),
    getAttemptMethodCode(attempt) || attempt?.channel,
    Boolean(qrisSrc),
  );
  const channelLabel = getPaymentChannelLabel(uiMethod, lang);
  const isCash = uiMethod === "cash";
  const isQris = uiMethod === "qris";
  const isCreditCard = uiMethod === "credit_card";
  const qrImage = qrisSrc || (isQris ? STATIC_QRIS_SRC : "");

  const pendingLabel = isCash
    ? t("student_spp_pending_cash")
    : isQris
      ? t("student_spp_pending_qris")
      : isCreditCard
        ? t("student_spp_pending_card")
        : t("student_spp_pending_transfer");

  const handleCopyVA = () => {
    if (!vaNumber) return;
    void navigator.clipboard.writeText(vaNumber);
    setCopied(true);
    toast.success(t("student_spp_toast_copied"));
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="animate-in fade-in scale-in-95 space-y-5 duration-200">
      <div className="relative space-y-5 overflow-hidden rounded-[24px] border border-slate-100 bg-white p-6 text-center shadow-sm">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/60 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
          {pendingLabel}
        </div>

        <div className="flex flex-col items-center justify-center">
          <div className="mb-2 flex h-12 w-16 items-center justify-center rounded-2xl border border-slate-200/60 bg-slate-50 p-2 shadow-2xs">
            {isQris ? (
              <QrCode className="h-8 w-8 text-slate-800" />
            ) : isCash ? (
              <Banknote className="h-7 w-7 text-slate-800" />
            ) : isCreditCard ? (
              <CreditCard className="h-7 w-7 text-slate-800" />
            ) : (
              <Landmark className="h-7 w-7 text-slate-800" />
            )}
          </div>
          <h2 className="text-base font-bold text-slate-800">{channelLabel}</h2>
          <p className="text-xs font-normal text-slate-400">
            {t("student_spp_bill_label")} {title}
          </p>
          {bill.invoice_number ? (
            <p className="mt-1 text-[11px] font-medium text-slate-500">
              {t("student_spp_invoice")}: {bill.invoice_number}
            </p>
          ) : null}
        </div>

        <div className="my-3 border-t border-b border-slate-100 py-4">
          <span className="text-xs font-medium tracking-wider text-slate-400 uppercase">
            {t("student_spp_total_to_pay")}
          </span>
          <div className="mt-1 text-2xl font-bold tabular-nums text-sky-600 sm:text-3xl">
            {formatIdr(animatedAmount)}
          </div>
        </div>

        {isQris ? (
          <div className="mx-auto max-w-[220px] rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center shadow-xs">
            <div className="mb-3 inline-block rounded-xl border border-slate-100 bg-white p-3 shadow-xs">
              {qrImage.startsWith("http") || qrImage.startsWith("data:") || qrImage.startsWith("/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrImage} alt="QRIS" className="h-40 w-40 object-contain" />
              ) : (
                <QrCode className="h-40 w-40 text-slate-900" />
              )}
            </div>
            <p className="text-[11px] leading-normal font-medium text-slate-600">
              {t("student_spp_qris_instruction")}
            </p>
          </div>
        ) : vaNumber ? (
          <div className="mx-auto flex max-w-sm items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
            <div className="text-left">
              <span className="block text-[11px] font-semibold text-slate-400 uppercase">
                {t("student_spp_va_number")}
              </span>
              <span className="mt-0.5 block font-mono text-base font-bold tracking-wider text-slate-900 sm:text-lg">
                {formatVaNumber(vaNumber)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyVA}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-100 active:scale-95"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? t("student_spp_copied") : t("student_spp_copy")}</span>
            </button>
          </div>
        ) : null}

        <div className="flex items-start justify-center gap-1.5 pt-1 text-xs font-normal text-slate-400">
          <Zap className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-500" aria-hidden />
          <span>
            {isCash ? t("student_spp_cash_instruction") : t("student_spp_validation_notice")}
          </span>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onCheckStatus}
            disabled={isCheckingStatus}
            className="flex w-full cursor-pointer items-center justify-center space-x-2 rounded-full bg-emerald-600 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-98 disabled:opacity-70"
          >
            {isCheckingStatus ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
            <span>{t("student_spp_check_status")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
