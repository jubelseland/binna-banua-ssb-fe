import type { LanguageCode } from "@/lib/i18n/dictionaries";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import type {
  StudentBill,
  StudentBillsSummary,
  StudentPayment,
  StudentPaymentAttempt,
} from "./payments.schemas";

export type BillIconKind = "urgent" | "event" | "spp";
export type PaymentChannelOption = {
  id: "cash" | "transfer";
  nameId: string;
  nameEn: string;
  descriptionId: string;
  descriptionEn: string;
};

export const PAYMENT_CHANNELS: PaymentChannelOption[] = [
  {
    id: "cash",
    nameId: "Tunai",
    nameEn: "Cash",
    descriptionId: "Bayar langsung di sekretariat SSB",
    descriptionEn: "Pay in person at the SSB office",
  },
  {
    id: "transfer",
    nameId: "Transfer Bank",
    nameEn: "Bank Transfer",
    descriptionId: "Diverifikasi admin SSB • Tanpa biaya gateway",
    descriptionEn: "Verified by SSB admin • No gateway fee",
  },
];

const PAID_STATUS_CODES = new Set(["paid", "lunas", "settled", "completed", "success"]);
const OUTSTANDING_STATUS_CODES = new Set([
  "issued",
  "unpaid",
  "pending",
  "partial",
  "overdue",
  "terbit",
  "jatuh_tempo",
]);

function firstNumber(...values: Array<number | null | undefined>) {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return 0;
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function firstText(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

export function formatIdr(amount: number) {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function formatPaymentDate(iso: string | null | undefined, lang: LanguageCode) {
  if (!iso) return "";
  const date = iso.includes("T") ? new Date(iso) : new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatPaymentDateTime(iso: string | null | undefined, lang: LanguageCode) {
  if (!iso) return "";
  const date = iso.includes("T") ? new Date(iso) : new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatVaNumber(raw: string) {
  return raw.replace(/\s/g, "").replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function getBillTitle(bill: StudentBill | null | undefined, lang: LanguageCode = "id") {
  if (!bill) return "";
  return (
    getLocalizedText(bill.title, lang) ||
    firstText(bill.bill_type?.name, bill.invoice_number) ||
    "Tagihan"
  );
}

export function getBillNotes(bill: StudentBill | null | undefined, lang: LanguageCode = "id") {
  if (!bill) return "";
  return getLocalizedText(bill.notes, lang);
}

export function isBillPaid(bill: Pick<StudentBill, "status" | "status_code" | "outstanding_amount">) {
  if (bill.outstanding_amount > 0) return false;
  const code = String(bill.status_code || "").trim().toLowerCase();
  const status = String(bill.status || "").trim().toLowerCase();
  return PAID_STATUS_CODES.has(code) || PAID_STATUS_CODES.has(status);
}

export function isBillOutstanding(bill: StudentBill) {
  if (bill.outstanding_amount > 0) return true;
  if (isBillPaid(bill)) return false;
  const code = String(bill.status_code || "").trim().toLowerCase();
  return OUTSTANDING_STATUS_CODES.has(code);
}

export function isBillOverdue(bill: StudentBill) {
  if (!isBillOutstanding(bill) || !bill.due_date) return false;
  const due = bill.due_date.includes("T")
    ? new Date(bill.due_date)
    : new Date(`${bill.due_date}T23:59:59`);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < Date.now();
}

export function getBillPayAmount(bill: StudentBill) {
  return firstNumber(bill.outstanding_amount, bill.amount_due, bill.original_amount);
}

export function sumOutstandingAmount(bills: StudentBill[]) {
  return bills.reduce((sum, bill) => sum + Math.max(0, bill.outstanding_amount || 0), 0);
}

/** @deprecated Use sumOutstandingAmount. */
export function sumPendingAmount(bills: StudentBill[]) {
  return sumOutstandingAmount(bills.filter(isBillOutstanding));
}

export function hasSummaryAmount(summary?: StudentBillsSummary | null) {
  if (!summary) return false;
  return [
    summary.outstanding_amount,
    summary.total_outstanding,
    summary.outstanding_total,
    summary.amount_due,
    summary.total_due,
    summary.total_unpaid,
  ].some((value) => typeof value === "number" && Number.isFinite(value));
}

export function hasSummaryCount(summary?: StudentBillsSummary | null) {
  if (!summary) return false;
  return [
    summary.unpaid_count,
    summary.pending_count,
    summary.active_count,
    summary.issued_count,
    summary.active_bills,
  ].some((value) => typeof value === "number" && Number.isFinite(value));
}

export function getSummaryOutstanding(summary?: StudentBillsSummary | null) {
  if (!summary) return 0;
  return firstNumber(
    summary.outstanding_amount,
    summary.total_outstanding,
    summary.outstanding_total,
    summary.amount_due,
    summary.total_due,
    summary.total_unpaid,
  );
}

export function getSummaryActiveCount(summary?: StudentBillsSummary | null) {
  if (!summary) return 0;
  return firstNumber(
    summary.unpaid_count,
    summary.pending_count,
    summary.active_count,
    summary.issued_count,
    summary.active_bills,
  );
}

export function getBillIconKind(bill: StudentBill): BillIconKind {
  if (isBillOverdue(bill)) return "urgent";

  const haystack = [
    bill.bill_type?.code,
    bill.bill_type?.name,
    getLocalizedText(bill.title, "id"),
    getLocalizedText(bill.title, "en"),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (/event|tournament|piala|cup|registrasi|lomba|turnamen/.test(haystack)) {
    return "event";
  }

  return "spp";
}

export function getBillIconTone(bill: StudentBill) {
  if (isBillOverdue(bill)) {
    return "bg-rose-50 text-rose-500 border-rose-100";
  }
  return "bg-sky-50 text-sky-600 border-sky-100";
}

export function getPaymentChannelOption(channel: string | null | undefined) {
  const normalized = String(channel || "").trim().toLowerCase();
  return PAYMENT_CHANNELS.find((item) => item.id === normalized) ?? null;
}

export function getPaymentChannelLabel(
  channel: string | null | undefined,
  lang: LanguageCode = "id",
) {
  const option = getPaymentChannelOption(channel);
  if (option) return lang === "en" ? option.nameEn : option.nameId;
  return firstText(channel) || (lang === "en" ? "Bank Transfer" : "Transfer Bank");
}

export function getPaymentAmount(payment?: StudentPayment | null) {
  if (!payment) return 0;
  const record = payment as StudentPayment & {
    total_paid?: number;
    original_amount?: number;
    outstanding_amount?: number;
  };
  return firstNumber(
    payment.amount_paid,
    payment.amount,
    record.total_paid,
    record.original_amount,
  );
}

export function getPaymentPaidAt(payment?: StudentPayment | null) {
  if (!payment) return "";
  return firstText(payment.paid_at, payment.settled_at);
}

export function getPaymentBillId(payment?: StudentPayment | null) {
  if (!payment) return null;
  return firstText(payment.finance_bill_id, payment.bill?.id, payment.id) || null;
}

export function getPaymentTitle(payment?: StudentPayment | null, lang: LanguageCode = "id") {
  if (!payment) return "Pembayaran";
  if (payment.bill) return getBillTitle(payment.bill, lang);
  const record = payment as StudentPayment & { title?: unknown };
  return (
    getLocalizedText(record.title, lang) ||
    firstText(payment.invoice_number) ||
    "Pembayaran"
  );
}

export function isPaymentReceiptAvailable(payment?: StudentPayment | null) {
  if (!payment) return false;
  const record = payment as StudentPayment & { receipt_available?: boolean };
  if (payment.bill?.receipt_available || record.receipt_available) return true;
  const code = String(payment.status_code || payment.status || "").trim().toLowerCase();
  return PAID_STATUS_CODES.has(code) && Boolean(getPaymentBillId(payment));
}

export function isAttemptPaid(attempt: StudentPaymentAttempt | null | undefined) {
  if (!attempt) return false;
  const code = String(attempt.status_code || "").trim().toLowerCase();
  const status = String(attempt.status || "").trim().toLowerCase();
  return PAID_STATUS_CODES.has(code) || PAID_STATUS_CODES.has(status);
}

export function isAttemptPending(attempt: StudentPaymentAttempt | null | undefined) {
  if (!attempt) return false;
  if (isAttemptPaid(attempt)) return false;
  const code = String(attempt.status_code || attempt.status || "").trim().toLowerCase();
  return ["pending", "issued", "waiting", "unpaid", "processing", "created"].includes(code);
}

export function getAttemptInstructionValue(
  attempt: StudentPaymentAttempt | null | undefined,
  ...keys: string[]
) {
  const record = readRecord(attempt);
  if (!record) return "";
  return firstText(...keys.map((key) => record[key]));
}

export function getAttemptVaNumber(attempt: StudentPaymentAttempt | null | undefined) {
  return getAttemptInstructionValue(
    attempt,
    "va_number",
    "virtual_account",
    "account_number",
    "account_no",
  );
}

export function getAttemptQrisSrc(attempt: StudentPaymentAttempt | null | undefined) {
  return getAttemptInstructionValue(
    attempt,
    "qris_url",
    "qr_url",
    "qr_image_url",
    "qr_string",
    "qris",
  );
}

export function todayIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function buildNotaHtml(
  bill: StudentBill,
  payments: StudentPayment[],
  lang: LanguageCode = "id",
) {
  const title = getBillTitle(bill, lang);
  const latest = payments[0];
  const amount = formatIdr(bill.total_paid || getPaymentAmount(latest) || bill.amount_due);
  const paidAt =
    formatPaymentDateTime(getPaymentPaidAt(latest) || bill.issued_at, lang) ||
    formatPaymentDate(bill.due_date, lang) ||
    "-";
  const rows = [
    ["Invoice", bill.invoice_number || "-"],
    [lang === "en" ? "Student" : "Siswa", bill.student?.name || "-"],
    [lang === "en" ? "Type" : "Jenis", bill.bill_type?.name || "-"],
    [lang === "en" ? "Paid on" : "Tanggal bayar", paidAt],
    [lang === "en" ? "Method" : "Metode", getPaymentChannelLabel(latest?.channel || latest?.method, lang)],
    [lang === "en" ? "Status" : "Status", bill.status || (lang === "en" ? "Paid" : "Lunas")],
  ];

  const paymentRows = payments
    .map((payment) => {
      const when = formatPaymentDateTime(getPaymentPaidAt(payment), lang) || "-";
      const method = getPaymentChannelLabel(payment.channel || payment.method, lang);
      return `<tr><td>${when}</td><td>${method}</td><td>${formatIdr(getPaymentAmount(payment))}</td></tr>`;
    })
    .join("");

  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, sans-serif; color: #0f172a; padding: 32px; }
      h1 { font-size: 20px; margin: 0 0 4px; }
      .muted { color: #64748b; font-size: 12px; }
      .amount { font-size: 28px; font-weight: 700; margin: 16px 0; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th, td { text-align: left; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
      td:last-child, th:last-child { text-align: right; }
    </style>
  </head>
  <body>
    <p class="muted">${lang === "en" ? "Payment receipt" : "Kwitansi pembayaran"}</p>
    <h1>${title}</h1>
    <div class="amount">${amount}</div>
    <table>
      ${rows.map(([label, value]) => `<tr><th>${label}</th><td>${value}</td></tr>`).join("")}
    </table>
    ${
      paymentRows
        ? `<h2 style="font-size:14px;margin-top:24px">${lang === "en" ? "Payments" : "Rincian pembayaran"}</h2>
           <table><thead><tr><th>${lang === "en" ? "Date" : "Tanggal"}</th><th>${lang === "en" ? "Method" : "Metode"}</th><th>${lang === "en" ? "Amount" : "Nominal"}</th></tr></thead><tbody>${paymentRows}</tbody></table>`
        : ""
    }
  </body>
</html>`;
}

export function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
