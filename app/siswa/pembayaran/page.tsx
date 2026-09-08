"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  AlertCircle,
  CreditCard,
  QrCode,
  Sparkles,
  ChevronRight,
  Copy,
  Check,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { SppCard } from "@/components/cards/SppCard";
import {
  formatIdr,
  formatPaymentDate,
  formatVaNumber,
  getMethodDescriptionKey,
  getPaymentVaNumber,
  sumPendingAmount,
} from "@/lib/api/payments/payments.catalog";
import type { PaymentBill, PaymentMethod } from "@/lib/api/payments/payments.schemas";
import { useConfirmPayment, useStudentPayments } from "@/lib/api/payments/use-payments";

export default function StudentPaymentPage() {
  const router = useRouter();
  const { t, lang } = useTranslation();
  const { data, isLoading } = useStudentPayments();
  const confirmPayment = useConfirmPayment();

  const pendingBills = data?.pending ?? [];
  const historyBills = data?.history ?? [];
  const paymentMethods = data?.methods ?? [];
  const totalDue = sumPendingAmount(pendingBills);

  const [currentView, setCurrentView] = useState<"list" | "checkout" | "instruction">("list");
  const [activeTab, setActiveTab] = useState<"tagihan" | "riwayat">("tagihan");
  const [selectedBill, setSelectedBill] = useState<PaymentBill | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [copied, setCopied] = useState(false);

  const handleStartPay = (bill: PaymentBill) => {
    setSelectedBill(bill);
    setSelectedMethod(paymentMethods[0] ?? null);
    setCurrentView("checkout");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleProceedPayment = () => {
    if (!selectedBill || !selectedMethod) return;
    toast.success(t("student_spp_toast_method_selected").replace("{method}", selectedMethod.name), {
      description: t("student_spp_toast_prepare_payment"),
      duration: 1800,
    });
    setCurrentView("instruction");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinishPayment = async () => {
    if (!selectedBill || !selectedMethod) return;

    try {
      await confirmPayment.mutateAsync({
        billId: selectedBill.id,
        payload: { method_id: selectedMethod.id },
      });
    } catch {
      toast.error(t("student_spp_toast_confirm_error"));
      return;
    }

    toast.success(t("student_spp_toast_success_title"), {
      description: t("student_spp_toast_success_desc").replace("{title}", selectedBill.title),
      duration: 3500,
    });

    setActiveTab("riwayat");
    setCurrentView("list");
    setSelectedBill(null);
    setSelectedMethod(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCopyVA = () => {
    const va = getPaymentVaNumber(selectedMethod);
    if (!va) return;
    navigator.clipboard.writeText(va);
    setCopied(true);
    toast.success(t("student_spp_toast_copied"));
    setTimeout(() => setCopied(false), 3000);
  };

  const handleBackClick = () => {
    if (currentView === "instruction") {
      setCurrentView("checkout");
      return;
    }
    if (currentView === "checkout") {
      setCurrentView("list");
      return;
    }
    router.push("/siswa/dashboard");
  };

  const vaNumber = getPaymentVaNumber(selectedMethod);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className={`flex items-center space-x-3.5 ${currentView === "list" ? "mb-4" : ""}`}>
          <button
            onClick={handleBackClick}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {currentView === "list" && t("student_spp_title_list")}
              {currentView === "checkout" && t("student_spp_title_checkout")}
              {currentView === "instruction" && t("student_spp_title_instruction")}
            </h1>
          </div>
        </div>

        {currentView === "list" && (
          <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center justify-between animate-in fade-in duration-200">
            <button
              onClick={() => setActiveTab("tagihan")}
              className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "tagihan"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t("student_spp_tab_pending")} ({pendingBills.length})
            </button>
            <button
              onClick={() => setActiveTab("riwayat")}
              className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === "riwayat"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t("student_spp_tab_history")} ({historyBills.length})
            </button>
          </div>
        )}
      </div>

      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        {currentView === "list" && (
          <div className="space-y-5 animate-in slide-in-from-left-4 fade-in duration-200">
            {isLoading ? (
              <div className="space-y-5">
                <p className="sr-only">{t("student_spp_loading")}</p>
                <div className="h-40 rounded-[24px] bg-slate-200/70 animate-pulse" />
                <div className="space-y-3">
                  <div className="h-4 w-40 bg-slate-200/80 rounded-md animate-pulse" />
                  {Array.from({ length: 2 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-24 bg-white rounded-2xl border border-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              </div>
            ) : activeTab === "tagihan" ? (
              <>
                <div className="relative w-full rounded-[24px] bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 p-6 text-white shadow-sm overflow-hidden transition-all duration-200">
                  <div className="absolute right-[-20px] bottom-[-20px] opacity-15 pointer-events-none transform -rotate-12">
                    <CreditCard className="w-48 h-48 text-white" />
                  </div>
                  <div className="absolute -left-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />

                  <div className="relative z-10 flex flex-col items-start justify-between">
                    <div className="inline-flex items-center space-x-1.5 bg-white/20 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide uppercase mb-3 text-white border border-white/20">
                      <Sparkles className="w-3.5 h-3.5 text-yellow-200 animate-spin-slow" />
                      <span>{t("student_spp_total_to_pay")}</span>
                    </div>

                    <div className="text-2xl sm:text-3xl font-bold tracking-tight drop-shadow mb-4">
                      {formatIdr(totalDue)}
                    </div>

                    <div className="flex items-center space-x-2 w-full">
                      <span className="bg-rose-950/40 text-rose-100 px-3 py-1.5 rounded-xl text-xs font-medium border border-rose-400/30 flex items-center space-x-1.5 shadow-xs">
                        <AlertCircle className="w-4 h-4 text-yellow-300 flex-shrink-0" />
                        <span>
                          {pendingBills.length} {t("student_spp_active_bills")}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-400 px-1">
                    <span>{t("student_spp_list_detail_title")}</span>
                    <span>{t("student_spp_this_month")}</span>
                  </div>

                  {pendingBills.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-xs">
                      <p className="text-sm font-semibold text-slate-700">{t("student_spp_empty_title")}</p>
                      <p className="text-xs text-slate-400 mt-1">{t("student_spp_empty_desc")}</p>
                    </div>
                  ) : (
                    pendingBills.map((bill) => (
                      <SppCard key={bill.id} variant="pending" bill={bill} onPay={handleStartPay} />
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-slate-400 px-1">
                  <span>{t("student_spp_history_title")}</span>
                  <span>
                    {t("student_spp_history_total").replace("{count}", historyBills.length.toString())}
                  </span>
                </div>

                {historyBills.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-xs">
                    <p className="text-sm font-semibold text-slate-700">{t("student_spp_history_empty_title")}</p>
                    <p className="text-xs text-slate-400 mt-1">{t("student_spp_history_empty_desc")}</p>
                  </div>
                ) : (
                  historyBills.map((item) => (
                    <SppCard key={item.id} variant="history" historyBill={item} />
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {currentView === "checkout" && selectedBill && (
          <div className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-200">
            <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm relative overflow-hidden">
              <div className="absolute right-0 top-0 w-32 h-32 bg-sky-500/10 rounded-full blur-xl pointer-events-none" />

              <div className="flex justify-between items-start border-b border-slate-800 pb-3.5 mb-3.5">
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block">
                    {t("student_spp_checkout_detail")}
                  </span>
                  <h3 className="text-sm font-bold text-white mt-1">{selectedBill.title}</h3>
                  <span className="text-xs text-rose-400 font-medium mt-0.5 block">
                    {t("student_spp_checkout_due").replace(
                      "{date}",
                      formatPaymentDate(selectedBill.due_date, lang)
                    )}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-slate-300">{t("student_spp_checkout_total")}</span>
                <span className="text-xl sm:text-2xl font-bold text-sky-400">
                  {formatIdr(selectedBill.amount)}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-xs font-medium text-slate-400 px-1 block">
                {t("student_spp_choose_method")}
              </span>

              <div className="space-y-2.5">
                {paymentMethods.map((method) => {
                  const isSelected = selectedMethod?.id === method.id;
                  return (
                    <div
                      key={method.id}
                      onClick={() => setSelectedMethod(method)}
                      className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? "bg-sky-50/70 border-sky-500 shadow-xs"
                          : "bg-white border-slate-100 hover:border-slate-200 shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
                      }`}
                    >
                      <div className="flex items-center space-x-3.5">
                        <div className="w-12 h-10 bg-white rounded-xl border border-slate-100 shadow-xs flex items-center justify-center p-1.5 flex-shrink-0">
                          {method.type === "qris" ? (
                            <div className="bg-gradient-to-tr from-rose-500 to-sky-600 text-white font-bold text-[10px] w-full h-full rounded-lg flex items-center justify-center shadow-2xs">
                              QRIS
                            </div>
                          ) : (
                            <img
                              src={method.logo}
                              alt={method.name}
                              className="max-h-7 max-w-full object-contain"
                            />
                          )}
                        </div>

                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-800">{method.name}</span>
                          <span className="text-[11px] font-normal text-slate-400 mt-0.5">
                            {t(getMethodDescriptionKey(method))}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                          isSelected
                            ? "bg-sky-500 border-sky-500 text-white"
                            : "border-slate-300 bg-slate-50"
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleProceedPayment}
                className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-sky-600 text-white font-semibold text-sm shadow-sm transition-all active:scale-98 cursor-pointer flex items-center justify-center space-x-2"
              >
                <span>
                  {t("student_spp_continue_with")} {selectedMethod?.name.split(" ")[0]}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {currentView === "instruction" && selectedBill && selectedMethod && (
          <div className="space-y-5 animate-in scale-in-95 fade-in duration-200">
            <div className="bg-white border border-slate-100 rounded-[24px] p-6 text-center shadow-sm space-y-5 relative overflow-hidden">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/60 text-amber-700 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                {t("student_spp_waiting_payment")}
              </div>

              <div className="flex flex-col items-center justify-center">
                <div className="w-16 h-12 bg-slate-50 border border-slate-200/60 rounded-2xl flex items-center justify-center p-2 mb-2 shadow-2xs">
                  {selectedMethod.type === "qris" ? (
                    <QrCode className="w-8 h-8 text-slate-800" />
                  ) : (
                    <img
                      src={selectedMethod.logo}
                      alt={selectedMethod.name}
                      className="max-h-8 object-contain"
                    />
                  )}
                </div>
                <h2 className="text-base font-bold text-slate-800">{selectedMethod.name}</h2>
                <p className="text-xs text-slate-400 font-normal">
                  {t("student_spp_bill_label")} {selectedBill.title}
                </p>
              </div>

              <div className="border-t border-b border-slate-100 py-4 my-3">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  {t("student_spp_total_to_pay")}
                </span>
                <div className="text-2xl sm:text-3xl font-bold text-sky-600 mt-1">
                  {formatIdr(selectedBill.amount)}
                </div>
              </div>

              {selectedMethod.type === "qris" ? (
                <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl max-w-[220px] mx-auto text-center shadow-xs">
                  <div className="bg-white p-3 rounded-xl border border-slate-100 inline-block shadow-xs mb-3">
                    <QrCode className="w-40 h-40 text-slate-900" />
                  </div>
                  <p className="text-[11px] text-slate-600 font-medium leading-normal">
                    {t("student_spp_qris_instruction")}
                  </p>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl max-w-sm mx-auto flex items-center justify-between">
                  <div className="text-left">
                    <span className="text-[11px] font-semibold text-slate-400 block uppercase">
                      {t("student_spp_va_number")}
                    </span>
                    <span className="text-base sm:text-lg font-bold text-slate-900 font-mono tracking-wider mt-0.5 block">
                      {formatVaNumber(vaNumber)}
                    </span>
                  </div>
                  <button
                    onClick={handleCopyVA}
                    className="bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs px-3 py-2 rounded-xl border border-slate-200 shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? t("student_spp_copied") : t("student_spp_copy")}</span>
                  </button>
                </div>
              )}

              <div className="text-xs text-slate-400 font-normal pt-1 flex items-start justify-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" aria-hidden />
                <span>{t("student_spp_validation_notice")}</span>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleFinishPayment}
                  disabled={confirmPayment.isPending}
                  className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-all active:scale-98 cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-70"
                >
                  <ShieldCheck className="w-5 h-5" />
                  <span>{t("student_spp_paid_button")}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <MobileDock />
    </div>
  );
}
