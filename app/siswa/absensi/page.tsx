/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  useStudentAttendance,
  useStudentAttendanceSummary,
} from "@/lib/api/students/use-students";

import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  QrCode,
  User,
  ChevronRight,
  ChevronLeft,
  MapPin,
} from "lucide-react";

// Definisi Tipe dan Warna Absensi
type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpa";

interface AttendanceRecord {
  date: number; // Tanggal (1..31)
  status: AttendanceStatus;
  sessionTitle: string;
  coachName: string;
  time: string;
  location?: string;
  note?: string;
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

// Fallback jika API belum terhubung / mode offline tanpa auth
const FALLBACK_ATTENDANCE: Record<string, Record<number, AttendanceRecord>> = {
  "2026-8": {
    1: {
      date: 1,
      status: "hadir",
      sessionTitle: "Latihan Fisik & Stamina U-12",
      coachName: "Coach Budi Santosa",
      time: "15:30 WIB",
      note: "Performa lari luar biasa! Pertahankan stamina.",
    },
    2: {
      date: 2,
      status: "izin",
      sessionTitle: "Latihan Passing & Kontrol Bola",
      coachName: "Coach Hendra",
      time: "16:00 WIB",
      note: "Izin acara keluarga (sudah konfirmasi ke pelatih).",
    },
  },
};

function normalizeStatus(val?: string | null): AttendanceStatus | null {
  if (!val) return null;
  const s = String(val).toLowerCase().trim();
  if (s === "hadir" || s === "present" || s === "h" || s === "selesai")
    return "hadir";
  if (s === "izin" || s === "permit" || s === "leave" || s === "i")
    return "izin";
  if (s === "sakit" || s === "sick" || s === "s") return "sakit";
  if (s === "alpa" || s === "alpha" || s === "absent" || s === "a")
    return "alpa";
  return null;
}

function cleanHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseDateYMD(dateStr?: string | null) {
  if (!dateStr || typeof dateStr !== "string") return null;
  // 1. Ekstrak langsung YYYY-MM-DD
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return {
      year: parseInt(match[1], 10),
      month: parseInt(match[2], 10),
      day: parseInt(match[3], 10),
    };
  }
  // 2. Fallback via Date object
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    return {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
    };
  }
  return null;
}

function extractSummary(
  obj: any,
): { hadir: number; izin: number; sakit: number; alpa: number } | null {
  if (!obj || typeof obj !== "object") return null;

  // Jika response adalah array objek status count
  if (Array.isArray(obj)) {
    let hadir = 0,
      izin = 0,
      sakit = 0,
      alpa = 0;
    let matched = false;
    obj.forEach((entry: any) => {
      if (!entry || typeof entry !== "object") return;
      const s = normalizeStatus(
        entry.status || entry.status_code || entry.name || entry.label,
      );
      const count = Number(
        entry.count ?? entry.total ?? entry.value ?? entry.jumlah ?? 0,
      );
      if (s === "hadir") {
        hadir += count;
        matched = true;
      } else if (s === "izin") {
        izin += count;
        matched = true;
      } else if (s === "sakit") {
        sakit += count;
        matched = true;
      } else if (s === "alpa") {
        alpa += count;
        matched = true;
      }
    });
    if (matched) return { hadir, izin, sakit, alpa };
  }

  // Jika dibungkus dalam data / summary / statistics
  const target =
    obj.data?.summary ||
    obj.data?.statistics ||
    obj.data ||
    obj.summary ||
    obj.statistics ||
    obj;

  if (target && typeof target === "object" && !Array.isArray(target)) {
    const hadir = Number(
      target.hadir ??
        target.total_hadir ??
        target.hadir_count ??
        target.present ??
        target.total_present ??
        target.completed ??
        target.selesai ??
        target.attendance_count ??
        target.total_attendance ??
        NaN,
    );
    const izin = Number(
      target.izin ??
        target.total_izin ??
        target.izin_count ??
        target.permit ??
        target.leave ??
        NaN,
    );
    const sakit = Number(
      target.sakit ??
        target.total_sakit ??
        target.sakit_count ??
        target.sick ??
        NaN,
    );
    const alpa = Number(
      target.alpa ??
        target.total_alpa ??
        target.alpa_count ??
        target.alpha ??
        target.absent ??
        NaN,
    );

    if (!isNaN(hadir) || !isNaN(izin) || !isNaN(sakit) || !isNaN(alpa)) {
      return {
        hadir: isNaN(hadir) ? 0 : hadir,
        izin: isNaN(izin) ? 0 : izin,
        sakit: isNaN(sakit) ? 0 : sakit,
        alpa: isNaN(alpa) ? 0 : alpa,
      };
    }
  }

  return null;
}

export default function StudentAttendancePage() {
  const router = useRouter();

  // Inisialisasi waktu
  const now = useMemo(() => new Date(), []);
  const [currentYear, setCurrentYear] = useState<number>(() =>
    now.getFullYear(),
  );
  const [currentMonth, setCurrentMonth] = useState<number>(
    () => now.getMonth() + 1,
  ); // 1-indexed (1..12)
  const [selectedDate, setSelectedDate] = useState<number | null>(null);

  // Hubungkan ke API /api/v1/pwa/student/attendance
  const {
    data: apiResponse,
    isLoading: isAttendanceLoading,
    isError,
  } = useStudentAttendance({
    month: currentMonth,
    year: currentYear,
  });

  // Hubungkan ke API /api/v1/pwa/student/attendance/summary
  const { data: summaryResponse, isLoading: isSummaryLoading } =
    useStudentAttendanceSummary({
      month: currentMonth,
      year: currentYear,
    });

  const isLoading = isAttendanceLoading || isSummaryLoading;

  // Normalisasi data dari response API
  const { attendanceRecords, summaryStats } = useMemo(() => {
    let list: any[] = [];
    let apiSummary: {
      hadir?: number;
      izin?: number;
      sakit?: number;
      alpa?: number;
    } | null = null;

    if (apiResponse) {
      if (Array.isArray(apiResponse)) {
        list = apiResponse;
      } else if (Array.isArray(apiResponse.data)) {
        list = apiResponse.data;
      } else if (apiResponse.data && typeof apiResponse.data === "object") {
        if (Array.isArray(apiResponse.data.records)) {
          list = apiResponse.data.records;
        } else if (Array.isArray(apiResponse.data.attendances)) {
          list = apiResponse.data.attendances;
        } else if (Array.isArray(apiResponse.data.data)) {
          list = apiResponse.data.data;
        }
        if (apiResponse.data.summary) {
          apiSummary = apiResponse.data.summary;
        }
      } else if (Array.isArray(apiResponse.records)) {
        list = apiResponse.records;
      }

      if (apiResponse.summary) {
        apiSummary = apiResponse.summary;
      }
    }

    const records: Record<number, AttendanceRecord> = {};

    list.forEach((item: any) => {
      if (!item) return;

      const sessionObj = item.training_session || item.session;
      const status =
        normalizeStatus(item.status_code) ||
        normalizeStatus(item.status) ||
        "hadir";

      // Judul sesi latihan
      let sessionTitle =
        item.session_title ||
        sessionObj?.training_focus ||
        sessionObj?.title ||
        sessionObj?.name ||
        "";
      if (!sessionTitle || sessionTitle.trim() === "") {
        sessionTitle = sessionObj?.status
          ? `Sesi ${sessionObj.status}`
          : "Latihan SSB Binna Banua";
      }

      // Waktu sesi
      let timeStr = item.time || "-";
      if (sessionObj?.start_time && sessionObj?.end_time) {
        timeStr = `${String(sessionObj.start_time).substring(0, 5)} - ${String(sessionObj.end_time).substring(0, 5)} WIB`;
      } else if (sessionObj?.start_time) {
        timeStr = `${String(sessionObj.start_time).substring(0, 5)} WIB`;
      }

      // Pelatih / Lokasi
      const coachName =
        item.coach_name ||
        sessionObj?.coach?.name ||
        sessionObj?.coach_name ||
        (sessionObj?.location
          ? `Lokasi: ${sessionObj.location}`
          : "Pelatih SSB");

      // Catatan
      let noteStr = item.notes || item.note || sessionObj?.notes;
      if (!noteStr && sessionObj?.training_focus_description) {
        noteStr = cleanHtml(sessionObj.training_focus_description);
      }
      if (!noteStr && item.source) {
        noteStr = `Presensi terverifikasi via ${item.source}`;
      }

      const recordData: Omit<AttendanceRecord, "date"> = {
        status,
        sessionTitle,
        coachName,
        time: timeStr,
        location: sessionObj?.location || undefined,
        note: noteStr || undefined,
      };

      // Tanggal utama sesi latihan (sama persis dengan kolom "Tanggal" di Admin)
      // checked_at adalah timestamp waktu dicatat (kolom "Dicatat" di Admin)
      const sessionParts = parseDateYMD(
        sessionObj?.session_date ||
          item.attendance_date ||
          item.date ||
          item.checked_at,
      );

      if (
        sessionParts &&
        sessionParts.year === currentYear &&
        sessionParts.month === currentMonth
      ) {
        records[sessionParts.day] = {
          date: sessionParts.day,
          ...recordData,
        };
      }
    });

    // Jika API berhasil dipanggil (apiResponse ada), selalu gunakan data asli dari API
    // Hanya gunakan mock jika terjadi error / unauthenticated offline
    let finalRecords = records;
    if (!apiResponse && isError) {
      const fallbackKey = `${currentYear}-${currentMonth}`;
      finalRecords = FALLBACK_ATTENDANCE[fallbackKey] || {};
    }

    // Filter dan hitung ringkasan statistik per bulan sesuai Tanggal Sesi Latihan
    const monthlySummary = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };

    if (list.length > 0) {
      list.forEach((item: any) => {
        if (!item) return;

        const sessionObj = item.training_session || item.session;
        // Gunakan session_date (Tanggal Sesi Latihan) sebagai filter bulan
        const sessionParts = parseDateYMD(
          sessionObj?.session_date ||
            item.attendance_date ||
            item.date ||
            item.checked_at,
        );

        const isMatchMonth =
          sessionParts &&
          sessionParts.year === currentYear &&
          sessionParts.month === currentMonth;

        if (isMatchMonth) {
          const s =
            normalizeStatus(item.status_code) ||
            normalizeStatus(item.status) ||
            "hadir";

          if (s in monthlySummary) {
            monthlySummary[s as keyof typeof monthlySummary]++;
          }
        }
      });
    } else {
      // Fallback untuk mode simulasi/offline
      Object.values(finalRecords).forEach((rec) => {
        if (rec.status in monthlySummary) {
          monthlySummary[rec.status]++;
        }
      });
    }

    return {
      attendanceRecords: finalRecords,
      summaryStats: monthlySummary,
    };
  }, [apiResponse, isError, currentYear, currentMonth]);

  // Pilih tanggal terakhir secara derivatif saat belum ada pilihan manual.
  const attendanceDates = Object.keys(attendanceRecords).map(Number);
  const selectedDateValue =
    selectedDate ?? (attendanceDates.length > 0 ? Math.max(...attendanceDates) : now.getDate());

  // Perhitungan Kalender Bulan Aktif
  const daysOfWeek = ["S", "S", "R", "K", "J", "S", "M"]; // Senin sd Minggu
  const firstDayIndex = new Date(currentYear, currentMonth - 1, 1).getDay(); // 0 = Minggu, 1 = Senin, ...
  const emptyOffset = (firstDayIndex + 6) % 7; // Offset grid Senin = 0 sd Minggu = 6
  const totalDays = new Date(currentYear, currentMonth, 0).getDate();

  const isCurrentMonthNow =
    now.getFullYear() === currentYear && now.getMonth() + 1 === currentMonth;
  const todayDate = isCurrentMonthNow ? now.getDate() : null;

  const currentMonthName = MONTH_NAMES[currentMonth - 1];
  const periodLabel = `${currentMonthName} ${currentYear}`;

  const handlePrevMonth = () => {
    setSelectedDate(null);
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setSelectedDate(null);
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const getStatusBadge = (status?: AttendanceStatus) => {
    switch (status) {
      case "hadir":
        return {
          label: "Hadir",
          bg: "bg-emerald-500 text-white shadow-emerald-500/30",
          cardBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
        };
      case "izin":
        return {
          label: "Izin",
          bg: "bg-sky-500 text-white shadow-sky-500/30",
          cardBg: "bg-sky-50 text-sky-700 border-sky-200",
          dot: "bg-sky-500",
          icon: <Clock className="w-4 h-4 text-sky-600" />,
        };
      case "sakit":
        return {
          label: "Sakit",
          bg: "bg-orange-500 text-white shadow-orange-500/30",
          cardBg: "bg-orange-50 text-orange-700 border-orange-200",
          dot: "bg-orange-500",
          icon: <AlertCircle className="w-4 h-4 text-orange-600" />,
        };
      case "alpa":
        return {
          label: "Alpa",
          bg: "bg-rose-500 text-white shadow-rose-500/30",
          cardBg: "bg-rose-50 text-rose-700 border-rose-200",
          dot: "bg-rose-500",
          icon: <XCircle className="w-4 h-4 text-rose-600" />,
        };
      default:
        return null;
    }
  };

  const selectedRecord = attendanceRecords[selectedDateValue];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      {/* HEADER TOP BAR - CLEAN & SIMPLE */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push("/siswa/dashboard")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Absensi Latihan
            </h1>
          </div>
        </div>

        {/* Periode Badge */}
        <div className="bg-sky-50 text-sky-700 border border-sky-100 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-2xs">
          <Calendar className="w-3.5 h-3.5 text-sky-500" />
          <span>{periodLabel}</span>
        </div>
      </div>

      {/* CONTENT WRAPPER */}
      <div className="p-5 max-w-md mx-auto w-full space-y-6">
        {/* SCAN QR BANNER CARD */}
        <div className="bg-gradient-to-r from-sky-600 to-blue-600 rounded-2xl p-4 text-white shadow-lg shadow-sky-600/20 flex items-center justify-between">
          <div className="flex items-center space-x-3.5 min-w-0">
            <div className="w-11 h-11 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center text-white border border-white/20 shrink-0">
              <QrCode className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm tracking-tight text-white leading-snug">
                Presensi Scan QR
              </h3>
              <p className="text-[11px] text-sky-100 leading-snug mt-0.5 truncate">
                Arahkan kamera ke QR pelatih
              </p>
            </div>
          </div>
          <button
            onClick={() => router.push("/siswa/scan-qr")}
            className="px-3.5 py-2 bg-white text-sky-700 font-bold text-xs rounded-xl shadow-xs hover:bg-sky-50 active:scale-95 transition-all shrink-0 cursor-pointer ml-3 flex items-center space-x-1"
          >
            <span>Scan</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* RINGKASAN BULAN INI - 4 STATS CARDS WITH USER SPECIFIED COLORS */}
        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
              Ringkasan {currentMonthName} {currentYear}
            </h2>
            {isLoading && (
              <span className="text-[10px] text-slate-400 font-medium animate-pulse">
                Memperbarui data...
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {/* 1. Hadir (Hijau) */}
            <div className="bg-white border border-emerald-100 p-3.5 rounded-2xl shadow-xs flex flex-col items-center justify-center text-center transition-all hover:border-emerald-300">
              <span className="bg-emerald-50 text-emerald-700 text-[11px] font-extrabold px-2 py-0.5 rounded-md mb-1.5 border border-emerald-200/60">
                Hadir
              </span>
              <span className="text-2xl font-black text-slate-800 tracking-tight">
                {summaryStats.hadir}
              </span>
            </div>

            {/* 2. Izin (Biru) */}
            <div className="bg-white border border-sky-100 p-3.5 rounded-2xl shadow-xs flex flex-col items-center justify-center text-center transition-all hover:border-sky-300">
              <span className="bg-sky-50 text-sky-700 text-[11px] font-extrabold px-2 py-0.5 rounded-md mb-1.5 border border-sky-200/60">
                Izin
              </span>
              <span className="text-2xl font-black text-slate-800 tracking-tight">
                {summaryStats.izin}
              </span>
            </div>

            {/* 3. Sakit (Oren) */}
            <div className="bg-white border border-orange-100 p-3.5 rounded-2xl shadow-xs flex flex-col items-center justify-center text-center transition-all hover:border-orange-300">
              <span className="bg-orange-50 text-orange-700 text-[11px] font-extrabold px-2 py-0.5 rounded-md mb-1.5 border border-orange-200/60">
                Sakit
              </span>
              <span className="text-2xl font-black text-slate-800 tracking-tight">
                {summaryStats.sakit}
              </span>
            </div>

            {/* 4. Alpa (Merah) */}
            <div className="bg-white border border-rose-100 p-3.5 rounded-2xl shadow-xs flex flex-col items-center justify-center text-center transition-all hover:border-rose-300">
              <span className="bg-rose-50 text-rose-600 text-[11px] font-extrabold px-2 py-0.5 rounded-md mb-1.5 border border-rose-200/60">
                Alpa
              </span>
              <span className="text-2xl font-black text-slate-800 tracking-tight">
                {summaryStats.alpa}
              </span>
            </div>
          </div>
        </div>

        {/* KALENDER INTERAKTIF - MODERN CLEAN DESIGN */}
        <div className="bg-white border border-slate-200/80 rounded-[28px] p-5 sm:p-6 shadow-[0_6px_25px_rgba(0,0,0,0.04)]">
          {/* Header Kalender & Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-100 gap-y-2">
            <div className="flex items-center space-x-2">
              <span className="text-base font-black text-slate-900 tracking-tight">
                {periodLabel}
              </span>
              <div className="flex items-center space-x-0.5">
                <button
                  onClick={handlePrevMonth}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-500 transition-all cursor-pointer"
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-500 transition-all cursor-pointer"
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center space-x-3 text-[10px] font-bold text-slate-500">
              <span className="flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1" />
                Hadir
              </span>
              <span className="flex items-center">
                <span className="w-2 h-2 rounded-full bg-sky-500 mr-1" />
                Izin
              </span>
              <span className="flex items-center">
                <span className="w-2 h-2 rounded-full bg-orange-500 mr-1" />
                Sakit
              </span>
              <span className="flex items-center">
                <span className="w-2 h-2 rounded-full bg-rose-500 mr-1" />
                Alpa
              </span>
            </div>
          </div>

          {/* Hari dalam Seminggu (S S R K J S M) */}
          <div className="grid grid-cols-7 gap-1 text-center mb-3">
            {daysOfWeek.map((day, index) => (
              <div
                key={index}
                className={`text-xs font-extrabold py-1 ${
                  index >= 5 ? "text-rose-500" : "text-slate-400"
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Grid Angka Tanggal */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
            {/* Offset Kotak Kosong Sebelum Tanggal 1 */}
            {Array.from({ length: emptyOffset }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="h-10 sm:h-11 pointer-events-none"
              />
            ))}

            {/* Angka Tanggal Bulan Berjalan */}
            {Array.from({ length: totalDays }).map((_, idx) => {
              const dateNum = idx + 1;
              const record = attendanceRecords[dateNum];
              const badge = getStatusBadge(record?.status);
              const isSelected = selectedDateValue === dateNum;
              const isToday = dateNum === todayDate;

              return (
                <button
                  key={dateNum}
                  onClick={() => {
                    setSelectedDate(dateNum);
                    if (record) {
                      toast.info(
                        `Tanggal ${dateNum} ${currentMonthName}: ${badge?.label}`,
                        {
                          description: `Sesi: ${record.sessionTitle}`,
                          duration: 1500,
                        },
                      );
                    } else {
                      toast.info(
                        `Tanggal ${dateNum} ${currentMonthName} ${currentYear}`,
                        {
                          description: "Tidak ada jadwal latihan di hari ini.",
                          duration: 1500,
                        },
                      );
                    }
                  }}
                  className={`relative h-10 sm:h-11 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer outline-none ${
                    record && badge
                      ? `${badge.bg} shadow-md font-black scale-100 hover:scale-105`
                      : "text-slate-600 hover:bg-slate-50"
                  } ${
                    isSelected
                      ? "ring-2 ring-slate-900 ring-offset-2 scale-105 z-10 font-black"
                      : ""
                  } ${
                    isToday
                      ? "border-2 border-dashed border-sky-500 text-sky-600! font-black bg-sky-50/50"
                      : ""
                  }`}
                >
                  <span>{dateNum}</span>
                </button>
              );
            })}
          </div>

          {/* DETAIL SESI TANGGAL TERPILIH JIKA ADA RECORD */}
          {selectedRecord && (
            <div className="mt-4 pt-3.5 border-t border-slate-100">
              <div className="bg-slate-50/80 rounded-2xl p-3.5 border border-slate-100">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-extrabold text-slate-800">
                    Tgl {selectedRecord.date} {currentMonthName} ·{" "}
                    {selectedRecord.sessionTitle}
                  </span>
                  {getStatusBadge(selectedRecord.status) && (
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                        getStatusBadge(selectedRecord.status)?.cardBg
                      }`}
                    >
                      {getStatusBadge(selectedRecord.status)?.icon}
                      {getStatusBadge(selectedRecord.status)?.label}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    {selectedRecord.coachName}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {selectedRecord.time}
                  </span>
                  {selectedRecord.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {selectedRecord.location}
                    </span>
                  )}
                </div>
                {selectedRecord.note && (
                  <p className="text-[11px] text-slate-600 mt-2 pt-2 border-t border-slate-200/60 italic">
                    Catatan: {selectedRecord.note}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>💡 Rekapitulasi absensi latihan bulan berjalan.</span>
            {todayDate ? (
              <span className="text-sky-500 font-bold border border-sky-100 bg-sky-50 px-2 py-0.5 rounded-md">
                Hari ini: Tgl {todayDate}
              </span>
            ) : (
              <span className="text-slate-400 font-medium">Bulan lain</span>
            )}
          </div>
        </div>
      </div>

      {/* BILAH NAVIGASI RESMI DARI DASHBOARD */}
      <MobileDock />
    </div>
  );
}
