"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Download,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  buildNotaHtml,
  formatIdr,
  formatPaymentDate,
  formatPaymentDateTime,
  getBillTitle,
  getPaymentAmount,
  getPaymentChannelLabel,
  getPaymentPaidAt,
  triggerBlobDownload,
} from "@/lib/api/payments/payments.catalog";
import {
  useDownloadBillReceipt,
  useStudentBill,
  useStudentBillPayments,
  useStudentBillReceipt,
} from "@/lib/api/payments/use-payments";
import { useTranslation } from "@/store/i18n-store";

interface ReceiptSheetProps {
  billId: string | null;
  open: boolean;
  onClose: () => void;
}

export function ReceiptSheet({ billId, open, onClose }: ReceiptSheetProps) {
  const { t, lang } = useTranslation();
  const billQuery = useStudentBill(billId);
  const paymentsQuery = useStudentBillPayments(billId);
  const receiptQuery = useStudentBillReceipt(billId);
  const downloadReceipt = useDownloadBillReceipt();
  const [fileUrl, setFileUrl] = useState<string | null>(null);

  const bill = billQuery.data ?? null;
  const payments = Array.isArray(paymentsQuery.data)
    ? paymentsQuery.data
    : Array.isArray(bill?.payments)
      ? bill.payments
      : [];
  const receipt = receiptQuery.data ?? null;
  const latestPayment = payments[0];

  useEffect(() => {
    if (receipt?.kind !== "file") {
      setFileUrl(null);
      return;
    }
    const url = URL.createObjectURL(receipt.blob);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [receipt]);

  const isLoading = Boolean(billId) && billQuery.isPending && !bill;
  const title = bill ? getBillTitle(bill, lang) : t("student_spp_receipt_title");

  const htmlPreview = useMemo(() => {
    if (receipt?.kind === "html") return receipt.html;
    return null;
  }, [receipt]);

  const handleDownload = async () => {
    if (!billId) return;

    const save = (blob: Blob, fileName: string) => {
      triggerBlobDownload(blob, fileName);
      toast.success(t("student_spp_download_success"));
    };

    try {
      const result = await downloadReceipt.mutateAsync(billId);
      save(result.blob, result.fileName);
      return;
    } catch {
      // Fallback ke berkas receipt, lalu ke nota HTML dari data tagihan.
    }

    if (receipt?.kind === "file") {
      save(receipt.blob, receipt.fileName);
      return;
    }

    if (receipt?.kind === "html") {
      save(new Blob([receipt.html], { type: "text/html;charset=utf-8" }), `kwitansi-${billId}.html`);
      return;
    }

    if (bill) {
      save(
        new Blob([buildNotaHtml(bill, payments, lang)], { type: "text/html;charset=utf-8" }),
        `kwitansi-${bill.invoice_number || billId}.html`,
      );
      return;
    }

    toast.error(t("student_spp_download_error"));
  };

  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="receipt-sheet-title">
      <div className="space-y-4 pb-4">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {t("student_spp_receipt")}
          </p>
          <h2 id="receipt-sheet-title" className="mt-1 text-base font-bold text-slate-900">
            {title}
          </h2>
        </div>

        {isLoading ? (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl bg-slate-50">
            <Loader2 className="mb-2 h-7 w-7 animate-spin text-sky-500" />
            <p className="text-xs font-semibold text-slate-500">{t("student_spp_receipt_loading")}</p>
          </div>
        ) : !bill ? (
          <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl bg-slate-50 px-6 text-center">
            <AlertCircle className="mb-2 h-9 w-9 text-rose-300" />
            <p className="text-xs font-semibold text-slate-600">{t("student_spp_receipt_error")}</p>
            <button
              type="button"
              onClick={() => {
                void billQuery.refetch();
                void paymentsQuery.refetch();
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t("student_spp_retry")}
            </button>
          </div>
        ) : (
          <>
            {htmlPreview ? (
              <div className="h-[36dvh] overflow-hidden rounded-2xl border border-slate-100 bg-white">
                <iframe title={title} srcDoc={htmlPreview} className="h-full w-full border-0" />
              </div>
            ) : fileUrl ? (
              <div className="h-[36dvh] overflow-hidden rounded-2xl border border-slate-100 bg-slate-100">
                {receipt?.kind === "file" && receipt.mimeType.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fileUrl} alt={title} className="h-full w-full object-contain" />
                ) : (
                  <iframe title={title} src={fileUrl} className="h-full w-full border-0" />
                )}
              </div>
            ) : null}

            <div className="overflow-hidden rounded-[24px] border border-slate-100 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
              <div className="bg-slate-900 px-5 py-4 text-white">
                <p className="text-[11px] font-semibold tracking-[0.18em] text-slate-400 uppercase">
                  {t("student_spp_receipt_title")}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight">
                  {formatIdr(bill.total_paid || getPaymentAmount(latestPayment) || bill.amount_due)}
                </p>
                <p className="mt-1 text-xs text-emerald-300">{bill.status || t("student_spp_paid")}</p>
              </div>

              <div className="divide-y divide-slate-100 px-5 py-1 text-sm">
                <NotaRow label={t("student_spp_invoice")} value={bill.invoice_number || "-"} />
                <NotaRow label={t("student_spp_nota_student")} value={bill.student?.name || "-"} />
                <NotaRow label={t("student_spp_bill_type")} value={bill.bill_type?.name || "-"} />
                <NotaRow
                  label={t("student_spp_nota_date")}
                  value={
                    formatPaymentDateTime(getPaymentPaidAt(latestPayment) || bill.issued_at, lang) ||
                    formatPaymentDate(bill.due_date, lang) ||
                    "-"
                  }
                />
                <NotaRow
                  label={t("student_spp_nota_channel")}
                  value={getPaymentChannelLabel(latestPayment?.channel || latestPayment?.method, lang)}
                />
              </div>
            </div>

            {payments.length > 0 ? (
              <div className="space-y-2">
                {payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white px-4 py-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        {getPaymentChannelLabel(payment.channel || payment.method, lang)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatPaymentDateTime(getPaymentPaidAt(payment), lang) || "-"}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {formatIdr(getPaymentAmount(payment))}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </>
        )}

        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={!billId || downloadReceipt.isPending}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-semibold text-white disabled:opacity-70"
        >
          {downloadReceipt.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {downloadReceipt.isPending
            ? t("student_spp_downloading")
            : t("student_spp_download_receipt")}
        </button>
      </div>
    </BottomSheet>
  );
}

function NotaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="max-w-[60%] text-right text-xs font-semibold text-slate-800">{value}</span>
    </div>
  );
}
