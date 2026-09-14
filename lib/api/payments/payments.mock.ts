import { todayIsoDate } from "./payments.catalog";
import {
  paymentHistorySchema,
  type PaymentBill,
  type PaymentHistoryItem,
  type PaymentMethod,
  type StudentPayments,
} from "./payments.schemas";

const MOCK_VA_NUMBER = "8002018492841029";

const SEED_PENDING: PaymentBill[] = [
  {
    id: "spp-08",
    title: "SPP Bulan Agustus 2026 - Kelas U-17",
    due_date: "2026-08-10",
    amount: 200000,
    kind: "spp",
    is_urgent: true,
  },
  {
    id: "turnamen-gub",
    title: "Registrasi Piala Gubernur U-17",
    due_date: "2026-08-15",
    amount: 1500900,
    kind: "event",
    is_urgent: false,
  },
];

const SEED_HISTORY: PaymentHistoryItem[] = [
  {
    id: "spp-07",
    title: "SPP Bulan Juli 2026 - Kelas U-12",
    paid_at: "2026-07-02",
    amount: 200000,
    method: "QRIS BCA",
  },
  {
    id: "jersey-kit",
    title: "Kit Jersey Resmi SSB (Home & Away)",
    paid_at: "2026-06-18",
    amount: 350000,
    method: "Transfer Bank Mandiri",
  },
  {
    id: "spp-06",
    title: "SPP Bulan Juni 2026 - Kelas U-12",
    paid_at: "2026-06-03",
    amount: 200000,
    method: "QRIS GoPay",
  },
];

const SEED_METHODS: PaymentMethod[] = [
  {
    id: "qris",
    name: "QRIS (Semua Dompet Digital)",
    type: "qris",
    logo: "qris",
  },
  {
    id: "bca",
    name: "BCA Virtual Account",
    type: "bank",
    logo: "/bca.png",
    va_number: MOCK_VA_NUMBER,
  },
  {
    id: "bni",
    name: "BNI Virtual Account",
    type: "bank",
    logo: "/bni.png",
    va_number: MOCK_VA_NUMBER,
  },
  {
    id: "bri",
    name: "BRI Virtual Account / BRIVA",
    type: "bank",
    logo: "/bri.png",
    va_number: MOCK_VA_NUMBER,
  },
  {
    id: "btn",
    name: "BTN Virtual Account",
    type: "bank",
    logo: "/btn.png",
    va_number: MOCK_VA_NUMBER,
  },
];

let pendingBills = SEED_PENDING.map((bill) => ({ ...bill }));
let historyBills = SEED_HISTORY.map((item) => ({ ...item }));

function snapshot(): StudentPayments {
  return {
    pending: pendingBills.map((bill) => ({ ...bill })),
    history: historyBills.map((item) => ({ ...item })),
    methods: SEED_METHODS.map((method) => ({ ...method })),
  };
}

export function getMockStudentPayments(): StudentPayments {
  return snapshot();
}

export function confirmMockPayment(
  billId: string,
  methodId: string,
): PaymentHistoryItem {
  const billIndex = pendingBills.findIndex((bill) => bill.id === billId);
  if (billIndex < 0) {
    throw new Error("Tagihan tidak ditemukan atau sudah lunas.");
  }

  const bill = pendingBills[billIndex];
  const method = SEED_METHODS.find((item) => item.id === methodId);
  const paid = paymentHistorySchema.parse({
    id: bill.id,
    title: bill.title,
    paid_at: todayIsoDate(),
    amount: bill.amount,
    method: method?.name || "QRIS",
  });

  pendingBills = pendingBills.filter((item) => item.id !== billId);
  historyBills = [paid, ...historyBills];
  return paid;
}
