"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowLeft,
  Banknote,
  CircleHelp,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  CreditCard,
  Eye,
  FileText,
  Landmark,
  Loader2,
  LockKeyhole,
  QrCode,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatIdr,
  formatPaymentDate,
  getBillPayAmount,
  getBillTitle,
  getPaymentChannelLabel,
  type CheckoutPaymentMethod,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill } from "@/lib/api/payments/payments.schemas";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/store/i18n-store";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import styles from "./checkout-wallet.module.css";
import { InvoiceSheet } from "./invoice-sheet";
import { useCountUp } from "../_utils/use-count-up";

interface CheckoutViewProps {
  bill: StudentBill;
  methods: CheckoutPaymentMethod[];
  selectedChannel: string;
  isSubmitting: boolean;
  qrisCheckoutActive: boolean;
  billPaymentQris?: string | null;
  isBillPaymentQrisLoading?: boolean;
  isBillPaymentQrisError?: boolean;
  onRetryBillPaymentQris?: () => void;
  onSelectChannel: (channel: string) => void;
  onContinueQris: () => void;
  onBackToMethods: () => void;
  onSubmitQris: (amount: number, proofImage: File | null) => void;
  onSubmit: (proofImage?: File | null) => void;
}

const METHOD_ICONS: Record<string, typeof QrCode> = {
  qris: QrCode,
  va: Landmark,
  transfer: ArrowLeftRight,
  credit_card: CreditCard,
  cash: Banknote,
};

const HEM_SEAM = "M18 34 H372";
const CARD_SWAP_MS = 460;
const MAX_STACK_CARDS = 2;
const QRIS_LOGO_SRC = "https://upload.wikimedia.org/wikipedia/commons/e/e1/QRIS_logo.svg";

/** Bibir saku digambar berlapis: tiap lapisan mengikuti lengkung yang sama, digeser turun. */
function lipCurve(offsetY: number) {
  const top = offsetY.toFixed(1);
  const dip = (40 + offsetY).toFixed(1);
  return `M22 ${top} H56 C118 ${top} 150 ${dip} 195 ${dip} C240 ${dip} 272 ${top} 334 ${top} H368`;
}

export function CheckoutView({
  bill,
  methods,
  selectedChannel,
  isSubmitting,
  qrisCheckoutActive,
  billPaymentQris = null,
  isBillPaymentQrisLoading = false,
  isBillPaymentQrisError = false,
  onRetryBillPaymentQris,
  onSelectChannel,
  onContinueQris,
  onBackToMethods,
  onSubmitQris,
  onSubmit,
}: CheckoutViewProps) {
  const { t, lang } = useTranslation();
  const lipId = useId().replace(/:/g, "");
  const title = getBillTitle(bill, lang);
  const amount = getBillPayAmount(bill);
  const animatedAmount = useCountUp(amount, undefined, bill.id);
  const selected =
    methods.find(
      (method) =>
        method.id === selectedChannel ||
        method.kind === selectedChannel ||
        method.paymentMethodId === selectedChannel,
    ) ??
    methods[0] ??
    null;
  const isQris = selected?.kind === "qris";
  const hasQrisImage = Boolean(billPaymentQris);
  const qrisLoadError = isBillPaymentQrisError && !hasQrisImage;
  const isSubmittingQris = isSubmitting && isQris && qrisCheckoutActive;
  const dueLabel = formatPaymentDate(bill.due_date, lang);

  /** 2 kartu belakang + 1 kartu depan = 3 lapis. */
  const stackedCards = methods
    .filter((method) => method.paymentMethodId !== selected?.paymentMethodId)
    .slice(0, MAX_STACK_CARDS);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [cashConfirmOpen, setCashConfirmOpen] = useState(false);
  const [leavingCard, setLeavingCard] = useState<CheckoutPaymentMethod | null>(
    null,
  );
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [proofImageError, setProofImageError] = useState<string | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [proofPreviewOpen, setProofPreviewOpen] = useState(true);
  const shownCardRef = useRef(selected?.paymentMethodId ?? "");
  const proofImageInputRef = useRef<HTMLInputElement | null>(null);
  const proofPreviewUrlRef = useRef<string | null>(null);

  const clearProofPreview = () => {
    if (proofPreviewUrlRef.current) URL.revokeObjectURL(proofPreviewUrlRef.current);
    proofPreviewUrlRef.current = null;
    setProofPreviewUrl(null);
  };

  useEffect(
    () => () => {
      if (proofPreviewUrlRef.current) URL.revokeObjectURL(proofPreviewUrlRef.current);
    },
    [],
  );

  const handleProofImageChange = (file: File | null) => {
    setProofImageError(null);
    if (!file) {
      setProofImage(null);
      clearProofPreview();
      if (proofImageInputRef.current) proofImageInputRef.current.value = "";
      return;
    }

    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedTypes.has(file.type)) {
      setProofImage(null);
      clearProofPreview();
      setProofImageError(t("student_spp_qris_proof_invalid"));
      if (proofImageInputRef.current) proofImageInputRef.current.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProofImage(null);
      clearProofPreview();
      setProofImageError(t("student_spp_qris_proof_too_large"));
      if (proofImageInputRef.current) proofImageInputRef.current.value = "";
      return;
    }

    setProofImage(file);
    clearProofPreview();
    const previewUrl = URL.createObjectURL(file);
    proofPreviewUrlRef.current = previewUrl;
    setProofPreviewUrl(previewUrl);
    setProofPreviewOpen(true);
  };

  const handlePrimaryAction = () => {
    if (isQris && !qrisCheckoutActive) {
      onContinueQris();
      return;
    }
    if (isQris) {
      onSubmitQris(amount, proofImage);
      return;
    }
    if (selected?.kind === "cash") {
      setCashConfirmOpen(true);
      return;
    }
    onSubmit(null);
  };

  useEffect(() => {
    if (!selected || shownCardRef.current === selected.paymentMethodId) return;

    const previous =
      methods.find(
        (method) => method.paymentMethodId === shownCardRef.current,
      ) ?? null;
    shownCardRef.current = selected.paymentMethodId;
    setLeavingCard(previous);

    const timer = window.setTimeout(() => setLeavingCard(null), CARD_SWAP_MS);
    return () => window.clearTimeout(timer);
  }, [methods, selected]);

  const copyInvoice = () => {
    if (!bill.invoice_number) return;
    void navigator.clipboard.writeText(bill.invoice_number);
    toast.success(t("student_spp_toast_copied_invoice"));
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 space-y-6 duration-200">
      <div className={styles.wallet}>
        <div className={styles.cover} aria-hidden />

        {stackedCards.map((method, index) => (
          <div
            key={method.paymentMethodId}
            className={styles.stack}
            data-depth={stackedCards.length - index}
            aria-hidden
          />
        ))}

        {leavingCard ? (
          <article
            key={`${leavingCard.paymentMethodId}-leaving`}
            className={`${styles.card} ${styles.cardLeaving}`}
            aria-hidden
          >
            <h3 className={styles.cardTitle}>{title}</h3>
            <span className={styles.cardBadge}>{leavingCard.badge}</span>
          </article>
        ) : null}

        <article
          key={selected?.paymentMethodId ?? "empty"}
          className={styles.card}
        >
          <h3 className={styles.cardTitle}>{title}</h3>
          <span className={styles.cardBadge}>{selected?.badge ?? "PAY"}</span>
        </article>

        <section
          className={styles.pocketShell}
          aria-label={t("student_spp_total_to_pay")}
        >
          <div className={styles.pocket}>
            <svg
              className={styles.lip}
              viewBox="0 0 390 52"
              preserveAspectRatio="none"
              aria-hidden
            >
              <defs>
                <filter
                  id={`${lipId}-soft`}
                  x="-5%"
                  y="-120%"
                  width="110%"
                  height="340%"
                >
                  <feGaussianBlur stdDeviation="0.6" />
                </filter>
                <filter
                  id={`${lipId}-deep`}
                  x="-5%"
                  y="-120%"
                  width="110%"
                  height="340%"
                >
                  <feGaussianBlur stdDeviation="2.8" />
                </filter>
              </defs>

              {/* Bayangan kartu yang masuk ke dalam saku. */}
              <path
                d={lipCurve(3.2)}
                fill="none"
                stroke="rgba(8, 24, 80, 0.5)"
                strokeWidth="9"
                strokeLinecap="round"
                filter={`url(#${lipId}-deep)`}
              />
              {/* Punggung lipatan yang memantulkan cahaya, dibuat kabur agar bukan garis tempel. */}
              <path
                d={lipCurve(1.1)}
                fill="none"
                stroke="rgba(233, 243, 255, 0.62)"
                strokeWidth="1.4"
                strokeLinecap="round"
                filter={`url(#${lipId}-soft)`}
              />
              {/* Permukaan kulit yang melandai kembali di bawah lipatan. */}
              <path
                d={lipCurve(6.8)}
                fill="none"
                stroke="rgba(255, 255, 255, 0.11)"
                strokeWidth="6"
                strokeLinecap="round"
                filter={`url(#${lipId}-deep)`}
              />
              <path
                d={lipCurve(9)}
                fill="none"
                stroke="rgba(10, 27, 88, 0.28)"
                strokeWidth="3.2"
                strokeLinecap="round"
                filter={`url(#${lipId}-soft)`}
              />
              <path
                d={lipCurve(9)}
                fill="none"
                stroke="rgba(184, 208, 255, 0.62)"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeDasharray="1.7 4.1"
              />
            </svg>

            <svg
              className={styles.hem}
              viewBox="0 0 390 40"
              preserveAspectRatio="none"
              aria-hidden
            >
              <path
                d={HEM_SEAM}
                fill="none"
                stroke="rgba(9, 26, 84, 0.26)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d={HEM_SEAM}
                fill="none"
                stroke="rgba(176, 201, 255, 0.55)"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeDasharray="1.7 4.1"
              />
            </svg>

            <div className={styles.meta}>
              <span className={styles.label}>
                {t("student_spp_wallet_label")}
              </span>
              {dueLabel ? (
                <span className={styles.dueBlock}>
                  <span className={styles.dueLabel}>
                    {t("student_spp_due_label")}
                  </span>
                  <span className={styles.due}>
                    <CalendarDays className="h-3.5 w-3.5" />
                    {dueLabel}
                  </span>
                </span>
              ) : null}
            </div>

            <p className={styles.amount}>{formatIdr(animatedAmount)}</p>

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.pill}
                onClick={() => setInvoiceOpen(true)}
              >
                <FileText className="h-4 w-4" />
                <span className="truncate">
                  {t("student_spp_view_invoice")}
                </span>
              </button>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={copyInvoice}
                disabled={!bill.invoice_number}
                aria-label={t("student_spp_copy_invoice")}
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {!qrisCheckoutActive ? <div className="space-y-3">
        <span className="block px-1 text-[13px] font-medium text-slate-500">
          {t("student_spp_choose_method")}
        </span>

        <div className="rounded-[28px] bg-white p-2 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          {methods.map((method) => {
            const isSelected =
              selectedChannel === method.id ||
              selectedChannel === method.kind ||
              selected?.paymentMethodId === method.paymentMethodId;
            const Icon =
              METHOD_ICONS[method.kind] ?? METHOD_ICONS[method.id] ?? Landmark;
            const name = lang === "en" ? method.nameEn : method.nameId;

            return (
              <button
                key={method.paymentMethodId}
                type="button"
                onClick={() => onSelectChannel(method.id)}
                disabled={isSubmitting}
                aria-pressed={isSelected}
                className={`flex w-full cursor-pointer items-center gap-3.5 rounded-[22px] px-3.5 py-3.5 text-left transition-colors ${
                  isSelected
                    ? "bg-slate-50"
                    : "bg-transparent hover:bg-slate-50/80"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-slate-900">
                    {name}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    {lang === "en"
                      ? method.descriptionEn
                      : method.descriptionId}
                  </span>
                </span>
                <span
                  className={`flex size-5.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {isSelected ? <Check className="h-3 w-3 stroke-3" /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </div> : null}

      {isQris && qrisCheckoutActive ? (
        <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_12px_40px_rgba(15,23,42,0.06)]" aria-live="polite">
          <div className="px-5 pt-4">
            <button
              type="button"
              onClick={onBackToMethods}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full pr-3 text-xs font-semibold text-slate-600 transition-colors hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t("student_spp_qris_back_to_methods")}</span>
            </button>
          </div>

          <div className="space-y-5 p-5 pt-3">
            <div className="flex min-h-14 items-center justify-between gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={QRIS_LOGO_SRC}
                alt="QRIS, QR Code Standar Pembayaran Nasional"
                className="h-9 w-auto max-w-[68%] object-contain object-left"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/bb.png"
                alt="Binna Banua FC"
                className="size-12 shrink-0 object-contain"
              />
            </div>

            {isBillPaymentQrisLoading && !hasQrisImage ? (
              <div className="mx-auto flex aspect-square w-full max-w-72 flex-col items-center justify-center gap-3 rounded-2xl bg-slate-50 text-sm text-slate-500" role="status" aria-busy="true">
                <Loader2 className="h-7 w-7 animate-spin text-blue-700" aria-hidden="true" />
                <span>{t("student_spp_qris_loading")}</span>
              </div>
            ) : qrisLoadError ? (
              <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-800" role="alert">
                <p>{t("student_spp_qris_load_error")}</p>
                <button type="button" className="mt-2 min-h-11 font-semibold underline underline-offset-4" onClick={onRetryBillPaymentQris}>
                  {t("student_spp_qris_retry")}
                </button>
              </div>
            ) : billPaymentQris ? (
              <div className="mx-auto flex aspect-square w-full max-w-72 items-center justify-center rounded-[22px] bg-slate-50 p-3">
                {/* Signed tenant QRIS URL is short-lived and is served by the authenticated backend endpoint. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={billPaymentQris} alt={t("student_spp_qris_image_alt")} className="aspect-square w-full object-contain" />
              </div>
            ) : (
              <p className="rounded-2xl bg-amber-50 p-4 text-sm leading-5 text-amber-900" role="status">
                {t("student_spp_qris_unavailable")}
              </p>
            )}

            {hasQrisImage && !qrisLoadError ? (
              <div className="space-y-1 text-center">
                <p className="text-base font-semibold text-slate-900">Binna Banua FC</p>
                <p className="text-sm leading-6 text-slate-500">{t("student_spp_qris_instruction")}</p>
              </div>
            ) : null}

            {hasQrisImage && !qrisLoadError ? (
              <div className="border-t border-slate-100 pt-5">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <label htmlFor="student-spp-qris-proof" className="text-sm font-semibold text-slate-900">
                    {t("student_spp_qris_proof_label")}
                  </label>
                  <span className="text-[11px] font-semibold text-rose-700">{t("student_spp_qris_proof_required_badge")}</span>
                </div>
                <Input
                  ref={proofImageInputRef}
                  id="student-spp-qris-proof"
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={(event) => handleProofImageChange(event.currentTarget.files?.[0] ?? null)}
                  aria-describedby="student-spp-qris-proof-note"
                  aria-invalid={Boolean(proofImageError)}
                  className="h-auto min-h-11 cursor-pointer rounded-md bg-white py-2 text-sm file:mr-3 file:cursor-pointer file:rounded-md file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
                />
                <p id="student-spp-qris-proof-note" className="mt-2 text-xs text-slate-500">
                  {t("student_spp_qris_proof_note")}
                </p>
                {proofImage ? (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <div className="flex min-h-11 items-center gap-2">
                      <button
                        type="button"
                        aria-expanded={proofPreviewOpen}
                        onClick={() => setProofPreviewOpen((open) => !open)}
                        className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm font-medium text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t("student_spp_qris_proof_toggle")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleProofImageChange(null)}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-rose-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t("student_spp_qris_proof_remove")}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={t("student_spp_qris_proof_toggle")}
                        aria-expanded={proofPreviewOpen}
                        onClick={() => setProofPreviewOpen((open) => !open)}
                        className="flex size-8 shrink-0 items-center justify-center rounded-md text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${proofPreviewOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                      </button>
                    </div>
                    {proofPreviewOpen && proofPreviewUrl ? (
                      <div className="mt-2 flex min-h-36 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={proofPreviewUrl} alt={t("student_spp_qris_proof_preview")} className="max-h-[28rem] w-full object-contain" />
                      </div>
                    ) : null}
                  </div>
                ) : null}
                {proofImageError ? (
                  <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
                    <p>{proofImageError}</p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <button
        type="button"
        onClick={handlePrimaryAction}
        disabled={
          isSubmitting ||
          amount <= 0 ||
          !selected?.paymentMethodId ||
          (isQris && qrisCheckoutActive &&
            (isBillPaymentQrisLoading || !billPaymentQris || !proofImage))
        }
        aria-busy={isSubmitting}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0b1220] py-4 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(15,23,42,0.18)] transition-all hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
        <span>
          {isSubmittingQris
            ? t("student_spp_qris_sending")
            : isSubmitting
              ? t("student_spp_toast_prepare_payment")
            : isQris && qrisCheckoutActive
              ? t("student_spp_qris_confirm")
              : isQris
                ? t("student_spp_qris_continue")
              : `${t("student_spp_continue_with")} ${
                selected
                  ? lang === "en"
                    ? selected.nameEn
                    : selected.nameId
                  : getPaymentChannelLabel(selectedChannel, lang)
              }`}
        </span>
        {!isSubmitting ? <ChevronRight className="h-4 w-4" /> : null}
      </button>

      {isSubmitting && !isSubmittingQris ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-blue-100/90 bg-white/75 px-4 py-3 text-center text-xs leading-5 text-slate-600 shadow-[0_8px_24px_rgba(37,99,235,0.06)] backdrop-blur-xl"
        >
          {t("student_spp_va_creating_hint")}
        </p>
      ) : null}

      <InvoiceSheet
        bill={bill}
        methodLabel={
          selected
            ? lang === "en"
              ? selected.nameEn
              : selected.nameId
            : getPaymentChannelLabel(selectedChannel, lang)
        }
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
      />

      <BottomSheet
        open={cashConfirmOpen}
        onClose={() => setCashConfirmOpen(false)}
        labelledBy="cash-payment-confirm-title"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 pr-8">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <CircleHelp className="h-5 w-5" />
            </span>
            <div>
              <h2 id="cash-payment-confirm-title" className="text-base font-bold text-slate-900">
                {t("student_spp_cash_confirm_title")}
              </h2>
              <p className="mt-1 text-sm leading-5 text-slate-500">
                {t("student_spp_cash_confirm_desc")}
              </p>
            </div>
          </div>

          <div
            role="note"
            className="flex items-start gap-2.5 rounded-2xl bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-900"
          >
            <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>{t("student_spp_cash_confirm_method_locked")}</p>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
            <span className="text-sm text-slate-500">{t("student_spp_total_to_pay")}</span>
            <span className="text-base font-bold tabular-nums text-slate-900">{formatIdr(amount)}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setCashConfirmOpen(false)}
              className="min-h-12 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {t("student_spp_cash_confirm_cancel")}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setCashConfirmOpen(false);
                onSubmit(null);
              }}
              className="min-h-12 rounded-full bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? t("student_spp_toast_prepare_payment")
                : t("student_spp_cash_confirm_continue")}
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
