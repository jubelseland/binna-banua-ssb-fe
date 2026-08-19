import React from "react";
import { ChevronRight, CheckCircle2 } from "lucide-react";

export interface BillItem {
  id: string;
  title: string;
  dueDate: string;
  amount: string;
  type: string;
  isUrgent: boolean;
}

export interface HistoryBillItem {
  id: string;
  title: string;
  paidDate: string;
  amount: string;
  method: string;
}

interface SppCardProps {
  variant: "pending" | "history";
  bill?: BillItem;
  historyBill?: HistoryBillItem;
  onPay?: (bill: BillItem) => void;
}

export function SppCard({ variant, bill, historyBill, onPay }: SppCardProps) {
  if (variant === "pending" && bill) {
    return (
      <div className="bg-white border border-slate-100 hover:border-slate-200 p-4 sm:p-5 rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex items-center justify-between transition-all group">
        <div className="flex items-center space-x-3.5 flex-1 pr-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl flex-shrink-0 shadow-xs ${
              bill.isUrgent
                ? "bg-rose-50 text-rose-500 border border-rose-100"
                : "bg-sky-50 text-sky-600 border border-sky-100"
            }`}
          >
            {bill.isUrgent ? "⚠️" : "⚽"}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-800 group-hover:text-sky-600 transition-colors">
              {bill.title}
            </span>
            <span className="text-[11px] font-normal text-slate-400 mt-0.5">
              Jatuh Tempo: <span className="text-rose-500 font-medium">{bill.dueDate}</span>
            </span>
            <span className="text-sm sm:text-base font-bold text-slate-900 mt-1 block">
              {bill.amount}
            </span>
          </div>
        </div>

        <button
          onClick={() => onPay?.(bill)}
          className="bg-slate-900 hover:bg-sky-600 active:scale-95 text-white text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-xl shadow-xs flex items-center space-x-1 transition-all flex-shrink-0 cursor-pointer"
        >
          <span>Bayar</span>
          <ChevronRight className="w-3.5 h-3.5 opacity-70" />
        </button>
      </div>
    );
  }

  if (variant === "history" && historyBill) {
    return (
      <div className="bg-white border border-slate-100 p-4 sm:p-5 rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex items-center justify-between transition-all group">
        <div className="flex items-center space-x-3.5 flex-1 pr-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center text-xl flex-shrink-0 shadow-xs">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-800">
              {historyBill.title}
            </span>
            <span className="text-[11px] text-slate-400 font-normal mt-0.5">
              Lunas: <span className="text-slate-600 font-medium">{historyBill.paidDate}</span> •{" "}
              <span className="text-emerald-600 font-medium">{historyBill.method}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end">
          <span className="text-sm font-bold text-slate-900">
            {historyBill.amount}
          </span>
          <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full mt-1 border border-emerald-100">
            Lunas
          </span>
        </div>
      </div>
    );
  }

  return null;
}
