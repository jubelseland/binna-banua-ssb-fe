import {
  getBillDaysLeft,
  getPaymentPaidAt,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill, StudentPayment } from "@/lib/api/payments/payments.schemas";

export type DuePreset = "all" | "week" | "overdue";

export interface PaymentListFilter {
  duePreset: DuePreset;
  billTypeId: string;
  dateFrom: string;
  dateTo: string;
}

export const EMPTY_PAYMENT_FILTER: PaymentListFilter = {
  duePreset: "all",
  billTypeId: "all",
  dateFrom: "",
  dateTo: "",
};

export function isPaymentFilterActive(filter: PaymentListFilter) {
  return (
    filter.duePreset !== "all" ||
    filter.billTypeId !== "all" ||
    Boolean(filter.dateFrom) ||
    Boolean(filter.dateTo)
  );
}

export interface BillTypeOption {
  id: string;
  name: string;
}

function typeId(bill?: StudentBill | null) {
  return String(bill?.bill_type?.id || bill?.bill_type_id || bill?.bill_type?.code || "").trim();
}

function typeName(bill?: StudentBill | null) {
  return String(bill?.bill_type?.name || "").trim();
}

export function collectBillTypeOptions(bills: StudentBill[], payments: StudentPayment[]) {
  const map = new Map<string, string>();

  for (const bill of bills) {
    const id = typeId(bill);
    const name = typeName(bill);
    if (id && name) map.set(id, name);
  }

  for (const payment of payments) {
    const id = typeId(payment.bill);
    const name = typeName(payment.bill);
    if (id && name) map.set(id, name);
  }

  return [...map.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name, "id"));
}

function dayStamp(iso: string | null | undefined) {
  if (!iso) return null;
  const date = iso.includes("T") ? new Date(iso) : new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function inDateRange(iso: string | null | undefined, from: string, to: string) {
  if (!from && !to) return true;
  const day = dayStamp(iso);
  if (!day) return false;
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

function matchesDuePreset(bill: StudentBill, preset: DuePreset) {
  if (preset === "all") return true;
  const daysLeft = getBillDaysLeft(bill);
  if (daysLeft === null) return false;
  if (preset === "overdue") return daysLeft < 0;
  return daysLeft >= 0 && daysLeft <= 7;
}

export function filterPendingBills(bills: StudentBill[], filter: PaymentListFilter) {
  return bills.filter((bill) => {
    if (!matchesDuePreset(bill, filter.duePreset)) return false;
    if (filter.billTypeId !== "all" && typeId(bill) !== filter.billTypeId) return false;
    return inDateRange(bill.due_date || bill.issued_at, filter.dateFrom, filter.dateTo);
  });
}

export function filterHistoryPayments(items: StudentPayment[], filter: PaymentListFilter) {
  return items.filter((payment) => {
    if (filter.billTypeId !== "all" && typeId(payment.bill) !== filter.billTypeId) return false;
    return inDateRange(
      getPaymentPaidAt(payment) || payment.bill?.issued_at,
      filter.dateFrom,
      filter.dateTo,
    );
  });
}

export function sortBillsByDueDate(bills: StudentBill[]) {
  return [...bills].sort((left, right) => {
    const leftDays = getBillDaysLeft(left);
    const rightDays = getBillDaysLeft(right);
    if (leftDays === null && rightDays === null) return 0;
    if (leftDays === null) return 1;
    if (rightDays === null) return -1;
    return leftDays - rightDays;
  });
}
