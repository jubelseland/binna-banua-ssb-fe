"use client";

import { Award, Calendar } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

interface DashboardSummaryProps {
  attendancePercentage: string;
  attendanceComparison: string | null;
  onOpenAttendance: () => void;
  onOpenPayments: () => void;
}

export function DashboardSummary({
  attendancePercentage,
  attendanceComparison,
  onOpenAttendance,
  onOpenPayments,
}: DashboardSummaryProps) {
  const { t } = useTranslation();

  return (
    <div className="-mt-14 px-5 z-20 relative mb-6">
      <div className="w-full bg-white rounded-2xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-slate-100 flex items-center justify-between">
        {/* Tingkat Kehadiran */}
        <button
          type="button"
          onClick={onOpenAttendance}
          className="flex items-center space-x-3 flex-1 pl-1 cursor-pointer group text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-xl shadow-sm border border-sky-100 group-hover:scale-105 transition-transform">
            <Award className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-medium text-slate-400 leading-tight">
              {t("dash_attendance")}
            </span>
            <span className="text-base font-black text-slate-800 tracking-tight leading-tight">
              {attendancePercentage}
            </span>
            <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">
              {attendanceComparison || "\u00a0"}
            </span>
          </div>
        </button>

        {/* Vertical Divider */}
        <div className="h-10 w-px bg-slate-100 mx-2" />

        {/* Tunggakan SPP */}
        <button
          type="button"
          onClick={onOpenPayments}
          className="flex items-center space-x-3 flex-1 pr-1 cursor-pointer group text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-xl shadow-sm border border-sky-100 group-hover:scale-105 transition-transform">
            <Calendar className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-medium text-slate-400 leading-tight">
              {t("dash_spp_arrears")}
            </span>
            <span className="text-base font-black text-slate-800 tracking-tight leading-tight">
              Rp 350.000
            </span>
            <span className="text-[10px] text-amber-600 font-semibold mt-0.5">
              • 2 {t("dash_active_bills")}
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
