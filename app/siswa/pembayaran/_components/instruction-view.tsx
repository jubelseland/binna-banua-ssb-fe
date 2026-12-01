"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, ChevronDown, Clock3, Copy, Eye, Loader2, QrCode, ShieldCheck, Trash2 } from "lucide-react";
import { Great_Vibes } from "next/font/google";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSsbProfile } from "@/lib/api/home/use-home";
import {
  formatIdr,
  formatPaymentCode,
  getAttemptMethodCode,
  getAttemptPaymentCode,
  getBillPayAmount,
  getBillTitle,
  getPaymentChannelLabel,
  isAttemptPending,
  isBillPaymentAttemptRejected,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill, StudentPaymentAttempt } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";
import styles from "./instruction-panel.module.css";

const signature = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

interface InstructionViewProps {
  bill: StudentBill;
  attempt: StudentPaymentAttempt | null;
  selectedChannel?: string;
  paymentMethodName: string;
  isCheckingStatus: boolean;
  qrisImage: string | null;
  isQrisImageLoading: boolean;
  isSubmittingPayment: boolean;
  onCheckStatus: () => void;
  onRefreshQrisImage: () => void;
  onSubmitPayment: (amount: number, proofImage: File | null) => Promise<boolean>;
}

const MAX_PROOF_SIZE = 5 * 1024 * 1024;
const SUPPORTED_PROOF_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const SUPPORTED_PROOF_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);
const QRIS_LOGO_SRC = "https://upload.wikimedia.org/wikipedia/commons/e/e1/QRIS_logo.svg";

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
  paymentMethodName,
  isCheckingStatus,
  qrisImage,
  isQrisImageLoading,
  isSubmittingPayment,
  onCheckStatus,
  onRefreshQrisImage,
  onSubmitPayment,
}: InstructionViewProps) {
  const { t, lang } = useTranslation();
  const { data: ssbProfile } = useSsbProfile();
  const tenantName = (ssbProfile?.name?.trim() || "Akademi Binna Banua").replace(/\bSSB\b/g, "Akademi");
  const [copied, setCopied] = useState(false);
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);
  const [qrisImageFailed, setQrisImageFailed] = useState(false);
  const title = getBillTitle(bill, lang);
  const billName = bill.bill_type?.name?.trim() || title;
  const amount = getBillPayAmount(bill);
  const animatedAmount = useCountUp(amount, undefined, bill.id);
  const qrisSrc = qrisImage || "";
  const uiMethod = resolveUiMethod(
    selectedChannel || getAttemptMethodCode(attempt),
    getAttemptMethodCode(attempt) || attempt?.channel,
    Boolean(qrisSrc),
  );
  const isQris = uiMethod === "qris";
  const channelLabel = isQris
    ? paymentMethodName || getPaymentChannelLabel(uiMethod, lang)
    : getPaymentChannelLabel(uiMethod, lang);
  const isVirtualAccount = uiMethod === "va";
  const isCash = uiMethod === "cash";
  const isCreditCard = uiMethod === "credit_card";
  const qrImage = qrisSrc;
  const hasPendingAttempt = isAttemptPending(attempt);
  const isRejected = isBillPaymentAttemptRejected(bill, attempt);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    };
  }, [proofPreviewUrl]);

  const paymentCode = getAttemptPaymentCode(attempt, bill, uiMethod);
  const displayCode = paymentCode
    ? formatPaymentCode(paymentCode)
    : isVirtualAccount
      ? t("student_spp_btn_va_pending_code")
      : "";

  const kicker = isCash
    ? t("student_spp_pending_cash")
    : isQris
      ? t("student_spp_pending_qris")
      : isCreditCard
        ? t("student_spp_pending_card")
        : t("student_spp_pending_transfer");

  const hint = isCash
    ? t("student_spp_cash_instruction")
    : isCreditCard
      ? t("student_spp_card_instruction")
      : t("student_spp_validation_notice");

  const handleCopy = () => {
    if (!paymentCode) return;
    void navigator.clipboard.writeText(paymentCode);
    setCopied(true);
    toast.success(t("student_spp_toast_copied_code"));
    setTimeout(() => setCopied(false), 3000);
  };

  const handleProofChange = (file: File | null, input: HTMLInputElement) => {
    if (!file) {
      setProofImage(null);
      setProofPreviewUrl(null);
      return;
    }
    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    if (!SUPPORTED_PROOF_MIMES.has(file.type.toLowerCase()) && !SUPPORTED_PROOF_EXTENSIONS.has(extension)) {
      toast.error(t("student_spp_qris_proof_type"));
      input.value = "";
      setProofImage(null);
      setProofPreviewUrl(null);
      return;
    }
    if (file.size > MAX_PROOF_SIZE) {
      toast.error(t("student_spp_qris_proof_size"));
      input.value = "";
      setProofImage(null);
      setProofPreviewUrl(null);
      return;
    }
    setProofImage(file);
    setProofPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitPayment = async () => {
    if (!proofImage) {
      toast.error(t("student_spp_qris_proof_required"));
      return;
    }

    const submitted = await onSubmitPayment(amount, proofImage);
    if (!submitted) return;
    setProofImage(null);
    setProofPreviewUrl(null);
    if (proofInputRef.current) proofInputRef.current.value = "";
  };

  return (
    <div className={`animate-in fade-in slide-in-from-bottom-3 ${styles.shell} ${isQris ? styles.qrisShell : ""}`}>
      <section className={styles.panel} aria-label={t("student_spp_waiting_payment")}>
        <span className={styles.kicker}>{kicker}</span>
        <h2 className={styles.title}>{channelLabel}</h2>
        <div className={styles.meta}>
          <p className={styles.billName}>{billName}</p>
          {bill.invoice_number ? (
            <p className={styles.invoice}>
              <span className={styles.invoiceLabel}>{t("student_spp_invoice")}</span>
              <span className={styles.invoiceNo}>{bill.invoice_number}</span>
            </p>
          ) : null}
        </div>

        <span className={styles.label}>{t("student_spp_total_to_pay")}</span>
        <p className={styles.amount}>{formatIdr(animatedAmount)}</p>

        <div className={styles.glass}>
          <div className={styles.glassTop}>
            {isQris ? (
              <span className={styles.qrisBrand}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.qrisLogo} src={QRIS_LOGO_SRC} alt="QRIS, QR Code Standar Pembayaran Nasional" />
              </span>
            ) : (
              <>
                <span className={styles.marks} aria-hidden>
                  <span className={styles.chip} />
                  <svg className={styles.nfc} viewBox="0 0 24 24" fill="none">
                    <path d="M7 8.2c2.2 1.9 2.2 5.7 0 7.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M10.4 5.6c3.4 3 3.4 9.8 0 12.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M13.8 3.2c4.6 4 4.6 13.6 0 17.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </span>
                <button
                  type="button"
                  className={styles.copy}
                  onClick={handleCopy}
                  disabled={!paymentCode}
                  aria-label={t("student_spp_copy")}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              </>
            )}
          </div>

          {isQris ? (
            <div className={`${styles.glassBody} ${styles.qrisDetails}`}>
              <div className={styles.qrisDetail}>
                <span className={styles.codeLabel}>{t("student_spp_qris_method_label")}</span>
                <strong className={styles.qrisValue}>{paymentMethodName || "QRIS"}</strong>
              </div>
              <div className={styles.qrisDetail}>
                <span className={styles.codeLabel}>{t("student_spp_qris_merchant_label")}</span>
                <strong className={styles.qrisValue}>Binna Banua FC</strong>
              </div>
            </div>
          ) : (
            <div className={styles.glassBody}>
              <span className={styles.codeLabel}>{t("student_spp_payment_code")}</span>
              <span className={styles.code}>{displayCode}</span>
            </div>
          )}

          {!isQris ? (
            <div className={styles.signBand}>
              <span className={`${styles.sign} ${signature.className}`}>{tenantName}</span>
            </div>
          ) : null}
        </div>

        {!isQris ? <p className={styles.hint}>{hint}</p> : null}
      </section>

      {isQris ? (
        <div className={styles.sheet}>
          <div className={styles.qr}>
            <div className={styles.qrisHeading}>
              <span className={styles.qrisWordmark}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.qrisLogo} src={QRIS_LOGO_SRC} alt="QRIS, QR Code Standar Pembayaran Nasional" />
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.clubLogo} src="/bb.png" alt="Binna Banua FC" />
            </div>
            <div className={styles.qrFrame}>
              {isQrisImageLoading ? (
                <div className="flex min-h-44 min-w-44 flex-col items-center justify-center gap-3 px-4 text-center text-slate-500" role="status" aria-busy="true">
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                  <span className="text-xs">{t("student_spp_qris_loading")}</span>
                </div>
              ) : qrImage && !qrisImageFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrImage} alt="QRIS" onError={() => setQrisImageFailed(true)} />
              ) : (
                <div className="flex flex-col items-center gap-2 px-4 text-center text-slate-600">
                  <QrCode className="text-slate-900" />
                  <span className="text-xs">{t("student_spp_qris_unavailable")}</span>
                  <button
                    type="button"
                    className="text-xs font-semibold underline underline-offset-2"
                    onClick={() => {
                      setQrisImageFailed(false);
                      onRefreshQrisImage();
                    }}
                  >
                    {t("student_spp_qris_retry")}
                  </button>
                </div>
              )}
            </div>
            <p className={styles.qrHint}>{t("student_spp_qris_instruction")}</p>
            {!hasPendingAttempt ? (
              <div className={styles.qrisInfo}>
                <strong>Binna Banua FC</strong>
                <p>{t("student_spp_qris_scan_note")}</p>
              </div>
            ) : null}
          </div>

          {!hasPendingAttempt ? (
            <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
              {isRejected ? (
                <div className={styles.qrisRejected} role="alert">
                  <AlertCircle aria-hidden="true" />
                  <div>
                    <strong>{t("student_spp_qris_rejected_title")}</strong>
                    <p>
                      {attempt?.rejection_reason?.trim() ||
                        bill.provider_response_message?.trim() ||
                        t("student_spp_qris_rejected_desc")}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm leading-5 text-slate-600">
                  {t("student_spp_qris_scan_then_submit")}
                </p>
              )}

              <div className="space-y-2">
                <Label htmlFor="qris-proof" className="text-sm font-medium text-slate-700">
                  {t("student_spp_qris_proof")}
                </Label>
                <Input
                  id="qris-proof"
                  ref={proofInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(event) => handleProofChange(event.currentTarget.files?.[0] ?? null, event.currentTarget)}
                  disabled={isSubmittingPayment}
                  required
                  aria-required="true"
                  className="h-auto min-h-11 cursor-pointer py-2 text-sm file:mr-3 file:cursor-pointer file:rounded-md file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
                />
                <p className="text-xs font-normal text-slate-500">{t("student_spp_qris_proof_hint")}</p>
                {proofImage && proofPreviewUrl ? (
                  <div className={styles.proofPreviewRow}>
                    <details className={styles.proofPreview} open>
                      <summary>
                        <Eye aria-hidden="true" />
                        <span>{t("student_spp_qris_proof_toggle")}</span>
                        <ChevronDown className={styles.proofPreviewChevron} aria-hidden="true" />
                      </summary>
                      <div className={styles.proofPreviewContent}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={proofPreviewUrl} alt={t("student_spp_qris_proof_preview")} />
                      </div>
                    </details>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={isSubmittingPayment}
                      aria-label={t("student_spp_qris_proof_remove")}
                      title={t("student_spp_qris_proof_remove")}
                      className="absolute right-9 top-2 z-10 h-7 w-auto gap-1 rounded-md px-2 text-xs"
                      onClick={() => {
                        setProofImage(null);
                        setProofPreviewUrl(null);
                        if (proofInputRef.current) proofInputRef.current.value = "";
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t("student_spp_qris_proof_remove")}</span>
                    </Button>
                  </div>
                ) : null}
              </div>

            </div>
          ) : (
            <div className={styles.qrisPending} role="status">
              <span className={styles.qrisPendingIcon} aria-hidden="true">
                <Clock3 />
              </span>
              <p>{t("student_spp_qris_waiting_verification")}</p>
            </div>
          )}
        </div>
      ) : null}

      {isQris ? (
        <div className={styles.qrisBottomBar}>
          <button
            type="button"
            className={styles.cta}
            onClick={
              hasPendingAttempt
                ? onCheckStatus
                : handleSubmitPayment
            }
            disabled={
              hasPendingAttempt
                ? isCheckingStatus
                : isSubmittingPayment ||
                  isQrisImageLoading ||
                  !qrImage ||
                  qrisImageFailed ||
                  !proofImage
            }
            aria-busy={hasPendingAttempt ? isCheckingStatus : isSubmittingPayment}
          >
            {hasPendingAttempt ? (
              isCheckingStatus ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )
            ) : isSubmittingPayment ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : null}
            <span>
              {hasPendingAttempt
                ? t("student_spp_check_status")
                : isSubmittingPayment
                  ? t("student_spp_qris_sending")
                  : isRejected
                    ? t("student_spp_qris_resubmit")
                    : t("student_spp_qris_submit")}
            </span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={styles.cta}
          onClick={onCheckStatus}
          disabled={isCheckingStatus}
        >
          {isCheckingStatus ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <ShieldCheck className="h-5 w-5" />
          )}
          <span>{t("student_spp_check_status")}</span>
        </button>
      )}
    </div>
  );
}
