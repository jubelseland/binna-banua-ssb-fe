import type { DictionaryKey, LanguageCode } from "@/lib/i18n/dictionaries";
import type { PaymentBill, PaymentMethod } from "./payments.schemas";

export type BillIconKind = "urgent" | "event" | "spp";

export function formatIdr(amount: number) {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function formatPaymentDate(iso: string, lang: LanguageCode) {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatVaNumber(raw: string) {
  return raw.replace(/\s/g, "").replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function sumPendingAmount(bills: PaymentBill[]) {
  return bills.reduce((sum, bill) => sum + bill.amount, 0);
}

export function getBillIconKind(bill: PaymentBill): BillIconKind {
  if (bill.is_urgent) return "urgent";
  if (bill.kind === "event") return "event";
  return "spp";
}

export function getBillIconTone(bill: PaymentBill) {
  if (bill.is_urgent) {
    return "bg-rose-50 text-rose-500 border-rose-100";
  }
  return "bg-sky-50 text-sky-600 border-sky-100";
}

export function getMethodDescriptionKey(method: PaymentMethod): DictionaryKey {
  return method.type === "qris"
    ? "student_spp_method_desc_digital"
    : "student_spp_method_desc_auto";
}

export function getPaymentVaNumber(method?: PaymentMethod | null) {
  return method?.va_number || "";
}

export function todayIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
