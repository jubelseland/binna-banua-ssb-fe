import { create } from "zustand";

export type PaymentView = "list" | "checkout" | "instruction";
export type PaymentTab = "tagihan" | "riwayat";

interface PaymentUiState {
  view: PaymentView;
  activeTab: PaymentTab;
  selectedBillId: string | null;
  selectedChannel: string;
  receiptBillId: string | null;
  lastAttemptId: string | null;
  setTab: (tab: PaymentTab) => void;
  openCheckout: (billId: string) => void;
  openInstruction: (attemptId?: string | null) => void;
  openReceipt: (billId: string) => void;
  closeReceipt: () => void;
  setChannel: (channel: string) => void;
  backFromFlow: () => PaymentView;
  resetFlow: () => void;
  showHistory: () => void;
}

const INITIAL_FLOW = {
  view: "list" as const,
  selectedBillId: null,
  selectedChannel: "transfer",
  lastAttemptId: null,
};

export const usePaymentUiStore = create<PaymentUiState>((set, get) => ({
  ...INITIAL_FLOW,
  activeTab: "tagihan",
  receiptBillId: null,
  setTab: (activeTab) => set({ activeTab, view: "list" }),
  openCheckout: (selectedBillId) =>
    set({
      selectedBillId,
      view: "checkout",
      selectedChannel: "transfer",
      lastAttemptId: null,
    }),
  openInstruction: (attemptId) =>
    set({
      view: "instruction",
      lastAttemptId: attemptId ?? get().lastAttemptId,
    }),
  openReceipt: (receiptBillId) => set({ receiptBillId }),
  closeReceipt: () => set({ receiptBillId: null }),
  setChannel: (selectedChannel) => set({ selectedChannel }),
  backFromFlow: () => {
    const { view } = get();
    if (view === "instruction") {
      set({ view: "checkout" });
      return "checkout";
    }
    if (view === "checkout") {
      set(INITIAL_FLOW);
      return "list";
    }
    return "list";
  },
  resetFlow: () => set(INITIAL_FLOW),
  showHistory: () => set({ ...INITIAL_FLOW, activeTab: "riwayat" }),
}));
