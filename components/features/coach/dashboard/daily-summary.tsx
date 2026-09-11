"use client";

import { ClipboardCheck, TrendingUp, Users } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

export function DailySummary() {
  const { t } = useTranslation();

  return (
    <section>
      <h2 className="text-sm font-bold text-slate-800 mb-3 px-1">{t("coach_dash_stats")}</h2>
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-[24px] p-4 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-blue-300 transition-colors">
          <div className="flex justify-between items-start mb-2">
            <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center">
              <Users className="w-4 h-4 text-blue-600" />
            </div>
            <div className="flex items-center space-x-1 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
              <TrendingUp className="w-3 h-3 text-emerald-600" />
              <span className="text-[9px] font-bold text-emerald-700">+2%</span>
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none">32</h3>
            <p className="text-[11px] font-semibold text-slate-500 mt-1">{t("coach_dash_total_active")}</p>
          </div>
          <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-blue-500 to-transparent opacity-30" />
        </div>

        <div className="bg-slate-900 rounded-[24px] p-4 text-white border border-slate-800 shadow-md relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_#ffffff_1px,_transparent_1px)] bg-[length:12px_12px]" />
          <div className="relative z-10 flex justify-between items-start mb-2">
            <div className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10">
              <ClipboardCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="bg-emerald-500/20 text-emerald-400 text-[9px] font-bold px-2 py-1 rounded-md border border-emerald-500/30">
              {t("coach_dash_target")}: 80%
            </span>
          </div>
          <div className="relative z-10 mt-3 flex items-end justify-between">
            <div>
              <h3 className="text-3xl font-black tracking-tight leading-none">27</h3>
              <p className="text-[11px] font-medium text-slate-400 mt-1">{t("coach_dash_present")}</p>
            </div>
            <div className="text-right">
              <span className="text-lg font-bold text-emerald-400">85%</span>
            </div>
          </div>
          <div className="relative z-10 w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-emerald-400 rounded-full" style={{ width: "85%" }} />
          </div>
        </div>
      </div>
    </section>
  );
}
