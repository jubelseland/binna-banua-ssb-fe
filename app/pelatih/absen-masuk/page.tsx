"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Camera, CalendarDays, CheckCircle2 } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { MobileDock } from "@/components/layouts/mobile-dock";

export default function CoachAttendanceDashboard() {
  const router = useRouter();
  const { t, lang } = useTranslation();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const formattedDate = time.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Dummy monthly data
  const daysInMonth = Array.from({ length: 30 }, (_, i) => i + 1);
  const presentDays = [1, 2, 3, 5, 6, 8, 9, 10, 12, 13];
  
  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-28 font-sans select-none">
      {/* HEADER ARCHED */}
      <div className="relative bg-gradient-to-b from-blue-700 via-blue-600 to-sky-500 pt-7 px-5 pb-10 text-white rounded-b-[40px] shadow-lg overflow-hidden">
        {/* Dekorasi Background */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-blue-400/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center mb-6">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-white transition-all shadow-sm border border-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="ml-4 text-lg font-bold tracking-tight">
            {t("coach_attendance_title") || "Absensi Guru"}
          </h1>
        </div>

        <div className="relative z-10 flex flex-col items-center justify-center mt-2">
          <span className="text-blue-100 text-xs font-semibold uppercase tracking-wider mb-2">
            {t("coach_attendance_current_time") || "Waktu Saat Ini"}
          </span>
          <div className="flex items-center space-x-3 mb-4">
            <Clock className="w-8 h-8 text-sky-200" />
            <span className="text-5xl font-black tracking-tighter drop-shadow-md">
              {formattedTime}
            </span>
          </div>
          <div className="bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/20 text-sm font-medium">
            {formattedDate}
          </div>
        </div>
      </div>

      <div className="p-5 max-w-md mx-auto w-full -mt-6 relative z-20 space-y-5">
        
        {/* MAIN ACTION CARD */}
        <div className="bg-white rounded-[28px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.06)] border border-slate-100 flex flex-col items-center text-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-sky-50 to-white opacity-50" />
          
          <div className="relative z-10 w-full flex justify-between items-center mb-6 px-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t("coach_attendance_status_today")}</span>
            <span className="bg-rose-50 text-rose-500 text-[10px] font-bold px-3 py-1 rounded-full border border-rose-100 flex items-center">
              <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse mr-1.5"></span>
              {t("coach_attendance_not_checked_in") || "Belum Absen"}
            </span>
          </div>

          <div className="relative z-10 mb-4">
            <div className="w-20 h-20 bg-sky-50 rounded-3xl flex items-center justify-center shadow-inner border border-sky-100 mb-4 rotate-3 group-hover:rotate-0 transition-transform duration-300 mx-auto">
              <Camera className="w-10 h-10 text-sky-500" />
            </div>
            <h2 className="text-lg font-black text-slate-800 mb-2">
              {t("coach_attendance_selfie") || "Selfie Kehadiran"}
            </h2>
            <p className="text-xs text-slate-500 px-4 leading-relaxed">
              {t("coach_attendance_location_note")}
            </p>
          </div>

          <button
            onClick={() => router.push("/pelatih/absen-masuk/kamera")}
            className="relative z-10 w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-sky-500 text-white font-bold shadow-[0_4px_15px_rgba(2,132,199,0.3)] hover:shadow-[0_6px_20px_rgba(2,132,199,0.4)] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Camera className="w-5 h-5" />
            <span>{t("coach_attendance_start")}</span>
          </button>
        </div>

        {/* SUMMARY CARD */}
        <div className="bg-white rounded-[24px] p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800 flex items-center">
              <CalendarDays className="w-4 h-4 mr-2 text-sky-500" />
              {t("coach_attendance_summary") || "Ringkasan Bulan Ini"}
            </h3>
            <span className="text-[10px] text-slate-400 font-semibold uppercase">Agustus</span>
          </div>

          <div className="flex flex-wrap gap-2 justify-center">
            {daysInMonth.map((day) => {
              const isPresent = presentDays.includes(day);
              const isToday = day === 14; // Dummy today date for visual
              return (
                <div 
                  key={day} 
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                    isToday ? 'bg-sky-500 text-white ring-2 ring-sky-200' : 
                    isPresent ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 
                    'bg-slate-50 text-slate-400 border border-slate-100'
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex justify-center space-x-4 text-[10px] font-semibold">
            <div className="flex items-center space-x-1.5 text-emerald-600">
              <div className="w-2 h-2 bg-emerald-400 rounded-sm"></div>
              <span>{t("coach_attendance_present")} (10)</span>
            </div>
            <div className="flex items-center space-x-1.5 text-rose-500">
              <div className="w-2 h-2 bg-rose-400 rounded-sm"></div>
              <span>{t("coach_attendance_absent")} (4)</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-400">
              <div className="w-2 h-2 bg-slate-200 rounded-sm"></div>
              <span>{t("coach_attendance_holiday")}</span>
            </div>
          </div>
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
