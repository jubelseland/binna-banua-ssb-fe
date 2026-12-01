"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { getSwipeX, useSwipeTabs } from "@/lib/hooks/use-swipe-tabs";
import { usePaymentUiStore } from "@/store/payment-ui-store";
import { BillsFilterSheet } from "./_components/bills-filter-sheet";
import { CheckoutView } from "./_components/checkout-view";
import { HistoryPaymentsPanel } from "./_components/history-payments-panel";
import { InstructionView } from "./_components/instruction-view";
import { PaymentHeader } from "./_components/payment-header";
import { PendingBillsPanel } from "./_components/pending-bills-panel";
import { ReceiptSheet } from "./_components/receipt-sheet";
import { SuccessView } from "./_components/success-view";
import {
  EMPTY_PAYMENT_FILTER,
  PAYMENT_PANEL_WIDTH,
  PAYMENT_TAB_COUNT,
  PAYMENT_TAB_VALUES,
  filterHistoryPayments,
  filterPendingBills,
  getBillTypeOptions,
  isPaymentFilterActive,
  sortBillsByDueDate,
  useStudentPaymentPage,
  type PaymentListFilter,
  type PaymentTab,
} from "./_utils";

export default function StudentPaymentPage() {
  const router = useRouter();
  const {
    t,
    view,
    activeTab,
    setTab,
    selectedBill,
    qrisCheckoutActive,
    billPaymentQris,
    isBillPaymentQrisLoading,
    isBillPaymentQrisError,
    retryBillPaymentQris,
    showQrisCheckout,
    hideQrisCheckout,
    hasSelectedBillId,
    isSelectedBillLoading,
    isSelectedBillError,
    retrySelectedBill,
    selectedChannel,
    paymentMethodName,
    paymentMethods,
    setChannel,
    pendingBills,
    historyItems,
    totalDue,
    activeCount,
    isListLoading,
    isListError,
    retryList,
    isHistoryLoading,
    isSubmitting,
    isSubmittingQris,
    isCheckingStatus,
    startPay,
    submitPayment,
    refreshSelectedBill,
    submitQrisPayment,
    qrisImage,
    isQrisImageLoading,
    refreshQrisImage,
    openHistoryReceipt,
    backFromFlow,
    resetFlow,
    skipCheckout,
    selectedAttempt,
  } = useStudentPaymentPage();
  const receiptBillId = usePaymentUiStore((state) => state.receiptBillId);
  const closeReceipt = usePaymentUiStore((state) => state.closeReceipt);
  const [listFilter, setListFilter] = useState<PaymentListFilter>(EMPTY_PAYMENT_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);

  const panelRefs = useRef<Record<PaymentTab, HTMLDivElement | null>>({
    tagihan: null,
    riwayat: null,
  });
  const [panelHeights, setPanelHeights] = useState<Record<PaymentTab, number>>({
    tagihan: 0,
    riwayat: 0,
  });
  const reduceMotion = useReducedMotion();
  const handleTabChange = (nextTab: PaymentTab) => {
    if (nextTab === activeTab) return;
    setTab(nextTab);
  };

  const visibleBills = useMemo(
    () => sortBillsByDueDate(filterPendingBills(pendingBills, listFilter)),
    [listFilter, pendingBills],
  );
  const visibleHistory = useMemo(
    () => filterHistoryPayments(historyItems, listFilter),
    [historyItems, listFilter],
  );
  const billTypes = useMemo(
    () => getBillTypeOptions(pendingBills, historyItems),
    [historyItems, pendingBills],
  );
  const filterActive = isPaymentFilterActive(listFilter);
  const { swipeOffsetX, isSwiping, containerWidth, ...swipeTabHandlers } = useSwipeTabs({
    value: activeTab,
    values: PAYMENT_TAB_VALUES,
    onValueChange: handleTabChange,
  });

  useEffect(() => {
    if (view !== "list") return;

    const panels = PAYMENT_TAB_VALUES
      .map((tab) => ({ tab, element: panelRefs.current[tab] }))
      .filter(
        (panel): panel is { tab: PaymentTab; element: HTMLDivElement } => panel.element !== null,
      );

    if (panels.length === 0) return;

    const updatePanelHeights = () => {
      setPanelHeights((current) => {
        let changed = false;
        const next = { ...current };

        for (const panel of panels) {
          const nextHeight = panel.element.offsetHeight;
          if (next[panel.tab] !== nextHeight) {
            next[panel.tab] = nextHeight;
            changed = true;
          }
        }

        return changed ? next : current;
      });
    };

    updatePanelHeights();
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(updatePanelHeights);
    panels.forEach((panel) => observer.observe(panel.element));
    return () => observer.disconnect();
  }, [view, visibleBills.length, visibleHistory.length, isListLoading, isHistoryLoading]);

  const handleBackClick = () => {
    if (view === "checkout" && qrisCheckoutActive) {
      hideQrisCheckout();
      return;
    }
    if (view === "instruction" && skipCheckout && pendingBills.length <= 1) {
      resetFlow();
      router.push("/siswa/dashboard");
      return;
    }
    if (view !== "list") {
      backFromFlow();
      return;
    }
    router.push("/siswa/dashboard");
  };

  const activeTabIndex = PAYMENT_TAB_VALUES.indexOf(activeTab);
  const adjacentTab = isSwiping
    ? swipeOffsetX < 0
      ? PAYMENT_TAB_VALUES[activeTabIndex + 1]
      : PAYMENT_TAB_VALUES[activeTabIndex - 1]
    : undefined;
  const activePanelHeight = panelHeights[activeTab];
  const swipePanelHeight =
    isSwiping && adjacentTab
      ? Math.max(activePanelHeight, panelHeights[adjacentTab])
      : activePanelHeight;

  return (
    <div
      className={`flex min-h-screen select-none flex-col font-sans text-slate-800 ${
        view === "list" ? "bg-slate-50 pb-8" : view === "success" ? "bg-white" : "bg-[#f3f6fb] pb-8"
      }`}
    >
      <PaymentHeader
        view={view}
        activeTab={activeTab}
        pendingCount={pendingBills.length}
        historyCount={historyItems.length}
        filterActive={filterActive}
        qrisCheckoutActive={qrisCheckoutActive}
        onBack={handleBackClick}
        onTabChange={setTab}
        onOpenFilter={() => setFilterOpen(true)}
      />

      <div className="mx-auto w-full max-w-lg space-y-5 p-5">
        {view === "list" && (
          <div
            {...swipeTabHandlers}
            className="touch-pan-y overflow-hidden"
            style={swipePanelHeight > 0 ? { height: swipePanelHeight } : undefined}
          >
            <div
              className="flex items-start"
              style={{
                width: `${PAYMENT_TAB_COUNT * 100}%`,
                transform: containerWidth > 0
                  ? `translate3d(${getSwipeX(activeTabIndex, swipeOffsetX, containerWidth)}px, 0, 0)`
                  : `translate3d(-${activeTabIndex * PAYMENT_PANEL_WIDTH}%, 0, 0)`,
                transition:
                  reduceMotion || isSwiping ? "none" : "transform 260ms cubic-bezier(0.2, 0, 0, 1)",
                willChange: isSwiping ? "transform" : "auto",
              }}
            >
              <div
                ref={(element) => {
                  panelRefs.current.tagihan = element;
                }}
                style={{ width: `${PAYMENT_PANEL_WIDTH}%` }}
                className="flex shrink-0 flex-col gap-5 px-1"
                aria-hidden={activeTab !== "tagihan"}
                inert={activeTab !== "tagihan"}
              >
                <PendingBillsPanel
                  isLoading={isListLoading}
                  isError={isListError}
                  totalDue={totalDue}
                  activeCount={activeCount}
                  bills={visibleBills}
                  isFiltered={filterActive}
                  playKey={`${view}-${activeTab}`}
                  onPay={startPay}
                  onRetry={retryList}
                />
              </div>
              <div
                ref={(element) => {
                  panelRefs.current.riwayat = element;
                }}
                style={{ width: `${PAYMENT_PANEL_WIDTH}%` }}
                className="flex shrink-0 flex-col gap-5 px-1"
                aria-hidden={activeTab !== "riwayat"}
                inert={activeTab !== "riwayat"}
              >
                <HistoryPaymentsPanel
                  isLoading={isHistoryLoading}
                  items={visibleHistory}
                  isFiltered={filterActive}
                  onOpenReceipt={openHistoryReceipt}
                />
              </div>
            </div>
          </div>
        )}

        {view !== "list" && !selectedBill && (
          <section
            role="status"
            className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm"
          >
            <p className="font-semibold text-slate-800">
              {isSelectedBillLoading ? t("student_spp_loading") : t("student_spp_load_error")}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
              {hasSelectedBillId && isSelectedBillError && (
                <button
                  type="button"
                  onClick={retrySelectedBill}
                  className="rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white"
                >
                  {t("student_spp_retry")}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  resetFlow();
                  setTab("tagihan");
                }}
                className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700"
              >
                {t("student_spp_back_to_bills")}
              </button>
            </div>
          </section>
        )}

        {view === "checkout" && selectedBill && (
          <CheckoutView
            bill={selectedBill}
            methods={paymentMethods}
            selectedChannel={selectedChannel}
            isSubmitting={isSubmitting}
            qrisCheckoutActive={qrisCheckoutActive}
            billPaymentQris={billPaymentQris}
            isBillPaymentQrisLoading={isBillPaymentQrisLoading}
            isBillPaymentQrisError={isBillPaymentQrisError}
            onRetryBillPaymentQris={retryBillPaymentQris}
            onSelectChannel={setChannel}
            onContinueQris={showQrisCheckout}
            onBackToMethods={hideQrisCheckout}
            onSubmitQris={(amount, proofImage) =>
              void submitQrisPayment(amount, proofImage)
            }
            onSubmit={(proofImage) => void submitPayment(proofImage)}
          />
        )}

        {view === "instruction" && selectedBill && (
          <InstructionView
            key={selectedBill.id}
            bill={selectedBill}
            attempt={selectedAttempt}
            selectedChannel={selectedChannel}
            paymentMethodName={paymentMethodName}
            isCheckingStatus={isCheckingStatus}
            qrisImage={qrisImage}
            isQrisImageLoading={isQrisImageLoading}
            isSubmittingPayment={isSubmittingQris}
            onCheckStatus={() => void refreshSelectedBill()}
            onRefreshQrisImage={refreshQrisImage}
            onSubmitPayment={submitQrisPayment}
          />
        )}

        {view === "success" && selectedBill && (
          <SuccessView
            bill={selectedBill}
            attempt={selectedAttempt}
            selectedChannel={selectedChannel}
            onHome={() => {
              resetFlow();
              router.push("/siswa/dashboard");
            }}
          />
        )}
      </div>

      <BillsFilterSheet
        open={filterOpen}
        tab={activeTab}
        filter={listFilter}
        billTypes={billTypes}
        onChange={setListFilter}
        onClose={() => setFilterOpen(false)}
      />
      <ReceiptSheet
        billId={receiptBillId}
        open={Boolean(receiptBillId)}
        onClose={closeReceipt}
      />
      {view !== "success" ? <MobileDock /> : null}
    </div>
  );
}
