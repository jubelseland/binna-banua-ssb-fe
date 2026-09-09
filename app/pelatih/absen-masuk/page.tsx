"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Camera,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Sparkles,
  Calendar,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useCoachSessions } from "@/lib/api/coach/use-coach";

function CoachAttendanceDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSessionId = searchParams.get("sessionId");
  const checkedInParam = searchParams.get("checkedIn");

  const { t } = useTranslation();
  const [time, setTime] = useState(new Date());
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(urlSessionId);

  // Ambil data sesi jadwal pelatih dari API
  const { data: rawSessions, isLoading: isLoadingSessions } = useCoachSessions();

  // Local state untuk tracking session yang sudah diabsen di sesi ini
  const [checkedInSessions, setCheckedInSessions] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (checkedInParam) {
      setCheckedInSessions((prev) => new Set(prev).add(checkedInParam));
    }
  }, [checkedInParam]);

  // Live timer jam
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

  const sessions = useMemo(() => {
    if (!rawSessions) return [];
    if (Array.isArray(rawSessions)) return rawSessions;
    if (Array.isArray((rawSessions as any).data)) return (rawSessions as any).data;
    return [];
  }, [rawSessions]);

  // Cari sesi untuk hari ini (format YYYY-MM-DD)
  const todayIso = useMemo(() => {
    const y = time.getFullYear();
    const m = String(time.getMonth() + 1).padStart(2, "0");
    const d = String(time.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [time]);

  // Sesi hari ini
  const todaySessions = useMemo(() => {
    return sessions.filter((s: any) => {
      const dateStr = s.session_date ? s.session_date.slice(0, 10) : "";
      return dateStr === todayIso;
    });
  }, [sessions, todayIso]);

  // Sesi aktif/terpilih
  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = sessions.find((s: any) => s.id === selectedSessionId);
      if (found) return found;
    }
    if (todaySessions.length > 0) {
      return todaySessions[0];
    }
    // Jika tidak ada sesi hari ini, ambil sesi terdekat yang ada
    const upcoming = sessions.filter((s: any) => {
      const dateStr = s.session_date ? s.session_date.slice(0, 10) : "";
      return dateStr >= todayIso;
    });
    if (upcoming.length > 0) return upcoming[0];
    return sessions[0] || null;
  }, [sessions, selectedSessionId, todaySessions, todayIso]);

  // Periksa apakah sesi ini sudah diabsen
  const isCheckedIn = useMemo(() => {
    if (!activeSession) return false;
    if (checkedInSessions.has(activeSession.id)) return true;
    if (
      activeSession.checked_in_at ||
      activeSession.coach_checked_in_at ||
      activeSession.attendance_status === "present" ||
      activeSession.coach_attendance
    ) {
      return true;
    }
    return false;
  }, [activeSession, checkedInSessions]);

  // Navigasi Bulan Kalender
  const handlePrevMonth = () => {
    setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const calYear = calendarDate.getFullYear();
  const calMonth = calendarDate.getMonth();
  const monthTitle = calendarDate.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  // Kalkulasi offset hari Senin dan total hari dalam bulan
  const firstDayIndex = new Date(calYear, calMonth, 1).getDay(); // 0 = Min, 1 = Sen
  const mondayOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  const totalDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const daysInMonth = Array.from({ length: totalDaysInMonth }, (_, i) => i + 1);

  const isCurrentMonthNow =
    time.getFullYear() === calYear && time.getMonth() === calMonth;
  const todayDate = isCurrentMonthNow ? time.getDate() : null;

  // Filter sesi untuk bulan yang sedang dilihat di kalender
  const sessionsThisMonth = useMemo(() => {
    return sessions.filter((s: any) => {
      if (!s.session_date) return false;
      const d = new Date(s.session_date);
      return d.getFullYear() === calYear && d.getMonth() === calMonth;
    });
  }, [sessions, calYear, calMonth]);

  const presentDays = useMemo(() => {
    const days: number[] = [];
    sessionsThisMonth.forEach((s: any) => {
      const d = new Date(s.session_date);
      const dayNum = d.getDate();
      if (
        s.checked_in_at ||
        s.coach_checked_in_at ||
        s.attendance_status === "present" ||
        s.status === "completed" ||
        checkedInSessions.has(s.id)
      ) {
        if (!days.includes(dayNum)) days.push(dayNum);
      }
    });
    return days;
  }, [sessionsThisMonth, checkedInSessions]);

  const scheduledDays = useMemo(() => {
    const days: number[] = [];
    sessionsThisMonth.forEach((s: any) => {
      const d = new Date(s.session_date);
      const dayNum = d.getDate();
      if (!days.includes(dayNum)) days.push(dayNum);
    });
    return days;
  }, [sessionsThisMonth]);

  const handleStartAttendance = () => {
    if (activeSession?.id) {
      router.push(`/pelatih/absen-masuk/kamera?sessionId=${activeSession.id}`);
    } else {
      router.push("/pelatih/absen-masuk/kamera");
    }
  };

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

          {/* Status Header */}
          <div className="relative z-10 w-full flex justify-between items-center mb-5 px-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              {t("coach_attendance_status_today")}
            </span>
            {isCheckedIn ? (
              <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-3 py-1 rounded-full border border-emerald-200 flex items-center shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                {t("coach_attendance_present") || "Sudah Absen"}
              </span>
            ) : (
              <span className="bg-rose-50 text-rose-500 text-[10px] font-bold px-3 py-1 rounded-full border border-rose-100 flex items-center shadow-xs">
                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse mr-1.5"></span>
                {t("coach_attendance_not_checked_in") || "Belum Absen"}
              </span>
            )}
          </div>

          {/* Selected Session Info if available */}
          {isLoadingSessions ? (
            <div className="relative z-10 w-full mb-4 py-2 flex items-center justify-center space-x-2 text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
              <span>Memuat sesi latihan...</span>
            </div>
          ) : activeSession ? (
            <div className="relative z-10 w-full mb-5 p-3 rounded-2xl bg-slate-50/90 border border-slate-100 text-left">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-sky-700 bg-sky-100/70 px-2 py-0.5 rounded-md">
                  {activeSession.training_focus || activeSession.title || "Sesi Latihan"}
                </span>
                {activeSession.start_time && (
                  <span className="text-[11px] font-semibold text-slate-600 flex items-center">
                    <Clock className="w-3 h-3 mr-1 text-slate-400" />
                    {activeSession.start_time.slice(0, 5)} - {activeSession.end_time?.slice(0, 5) || "Selesai"}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center truncate max-w-[200px]">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500 shrink-0" />
                  <span className="truncate">{activeSession.location || "Lapangan SSB"}</span>
                </span>
                {activeSession.session_date && (
                  <span className="text-[10px] text-slate-400">
                    {new Date(activeSession.session_date).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                )}
              </div>

              {/* Jika pelatih memiliki beberapa sesi hari ini, sediakan selector */}
              {todaySessions.length > 1 && (
                <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center space-x-1.5 overflow-x-auto">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mr-1 shrink-0">Pilih Sesi:</span>
                  {todaySessions.map((s: any, idx: number) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedSessionId(s.id)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-all shrink-0 cursor-pointer ${
                        activeSession?.id === s.id
                          ? "bg-sky-500 text-white border-sky-600"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Sesi #{idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="relative z-10 w-full mb-4 p-3 rounded-2xl bg-amber-50/80 border border-amber-100 text-left flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">
                Tidak ada sesi latihan terdaftar hari ini. Absensi tetap dapat dilakukan saat sesi dibuka.
              </p>
            </div>
          )}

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

          {isCheckedIn ? (
            <div className="relative z-10 w-full py-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold flex items-center justify-center space-x-2 shadow-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Absensi Sudah Tercatat</span>
            </div>
          ) : (
            <button
              onClick={handleStartAttendance}
              className="relative z-10 w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-sky-500 text-white font-bold shadow-[0_4px_15px_rgba(2,132,199,0.3)] hover:shadow-[0_6px_20px_rgba(2,132,199,0.4)] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>{t("coach_attendance_start")}</span>
            </button>
          )}
        </div>

        {/* SUMMARY CARD - KALENDER LENGKAP DENGAN FORMAT 7 HARI & NAVIGASI BULAN */}
        <div className="bg-white rounded-[28px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-slate-100">
          {/* Header Kalender dengan Navigasi Bulan */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <CalendarDays className="w-4 h-4 text-sky-500" />
              <h3 className="text-sm font-bold text-slate-800 tracking-tight">
                {t("coach_attendance_summary") || "Ringkasan Bulan Ini"}
              </h3>
            </div>

            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
                aria-label="Bulan Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-700 tracking-tight capitalize min-w-[110px] text-center">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
                aria-label="Bulan Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Hari dalam Seminggu (Sen - Min) */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase pb-2">
            <span>Sen</span>
            <span>Sel</span>
            <span>Rab</span>
            <span>Kam</span>
            <span>Jum</span>
            <span className="text-rose-400">Sab</span>
            <span className="text-rose-400">Min</span>
          </div>

          {/* Grid Angka Tanggal (7 Kolom dengan Offset Hari) */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {/* Slot Kosong Offset Hari Senin */}
            {Array.from({ length: mondayOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-9 w-full pointer-events-none" />
            ))}

            {daysInMonth.map((day) => {
              const isPresent = presentDays.includes(day);
              const isScheduled = scheduledDays.includes(day);
              const isToday = day === todayDate;

              const daySessions = sessionsThisMonth.filter((s: any) => {
                const d = new Date(s.session_date);
                return d.getDate() === day;
              });
              const hasSession = daySessions.length > 0;
              const isSelected =
                activeSession &&
                new Date(activeSession.session_date).getDate() === day &&
                isCurrentMonthNow;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    if (hasSession) {
                      setSelectedSessionId(daySessions[0].id);
                    }
                  }}
                  className={`h-9 w-full rounded-xl text-xs font-semibold flex flex-col items-center justify-center relative transition-all ${
                    hasSession ? "cursor-pointer" : "cursor-default"
                  } ${
                    isToday
                      ? "bg-sky-500 text-white font-bold shadow-xs ring-2 ring-sky-200 scale-105 z-10"
                      : isSelected
                      ? "bg-slate-900 text-white font-bold shadow-xs scale-105 z-10"
                      : isPresent
                      ? "bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 hover:bg-emerald-100"
                      : hasSession
                      ? "bg-sky-50 text-sky-700 font-bold border border-sky-100 hover:bg-sky-100"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span>{day}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      isToday
                        ? "bg-white"
                        : isPresent
                        ? "bg-emerald-500"
                        : isScheduled
                        ? "bg-sky-500"
                        : "bg-transparent"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Legend Status di Bagian Bawah */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-500">
            <div className="flex items-center space-x-1.5 text-emerald-600 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>
                {t("coach_attendance_present") || "Hadir"} ({presentDays.length})
              </span>
            </div>
            <div className="flex items-center space-x-1.5 text-sky-600 font-semibold">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              <span>Sesi ({scheduledDays.length})</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-400">
              <span className="w-2 h-2 rounded-full bg-slate-300" />
              <span>{t("coach_attendance_holiday") || "Libur"}</span>
            </div>
          </div>
        </div>
      </div>

      <MobileDock />
    </div>
  );
}

export default function CoachAttendanceDashboard() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-sky-500" />
        </div>
      }
    >
      <CoachAttendanceDashboardContent />
    </Suspense>
  );
}
