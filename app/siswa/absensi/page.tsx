"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Home,
  QrCode,
  BookOpen,
  User,
  ChevronRight,
  Info,
  Sparkles,
  MapPin,
} from "lucide-react";

// Definisi Tipe dan Warna Absensi persis sesuai arahan user
type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpa";

interface AttendanceRecord {
  date: number; // Tanggal di bulan Agustus 2026
  status: AttendanceStatus;
  sessionTitle: string;
  coachName: string;
  time: string;
  note?: string;
}

export default function StudentAttendancePage() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<number>(1); // Default tanggal latihan terakhir yang di-klik

  // Data Simulasi Latihan & Absensi untuk Bulan Agustus 2026 (SSB Binna Banua)
  const attendanceRecords: Record<number, AttendanceRecord> = {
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
  };

  // Statistik Ringkasan Bulan Ini
  const summaryStats = {
    hadir: 1, // Hijau
    sakit: 0, // Oren
    izin: 1,  // Biru
    alpa: 0,  // Merah
  };

  const daysOfWeek = ["S", "S", "R", "K", "J", "S", "M"]; // Senin sd Minggu (Agustus 2026 mulai hari Sabtu = offset 5 hari)
  const emptyOffset = 5; // 1 Agustus 2026 adalah hari Sabtu (di grid Senin-Minggu ada 5 kotak kosong di awal)
  const totalDaysInAugust = 31;
  const todayDate = 26; // Hari ini tanggal 26 Agustus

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

  const selectedRecord = attendanceRecords[selectedDate];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-32 select-none font-sans">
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
          <span>Agustus 2026</span>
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
              <h3 className="font-bold text-sm tracking-tight text-white leading-snug">Presensi Scan QR</h3>
              <p className="text-[11px] text-sky-100 leading-snug mt-0.5 truncate">Arahkan kamera ke QR pelatih</p>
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
          <h2 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-3 px-1">
            Ringkasan Bulan Ini
          </h2>
          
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
            <span className="text-base font-black text-slate-900 tracking-tight">
              Agustus 2026
            </span>

            <div className="flex items-center space-x-3 text-[10px] font-bold text-slate-500">
              <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-emerald-500 mr-1"/>Hadir</span>
              <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-sky-500 mr-1"/>Izin</span>
              <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-orange-500 mr-1"/>Sakit</span>
              <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-rose-500 mr-1"/>Alpa</span>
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

          {/* Grid Angka Tanggal (1-31) */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
            {/* Offset Kotak Kosong Sebelum Tanggal 1 */}
            {Array.from({ length: emptyOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-10 sm:h-11 pointer-events-none" />
            ))}

            {/* 31 Tanggal Agustus */}
            {Array.from({ length: totalDaysInAugust }).map((_, idx) => {
              const dateNum = idx + 1;
              const record = attendanceRecords[dateNum];
              const badge = getStatusBadge(record?.status);
              const isSelected = selectedDate === dateNum;
              const isToday = dateNum === todayDate;

              return (
                <button
                  key={dateNum}
                  onClick={() => {
                    setSelectedDate(dateNum);
                    if (record) {
                      toast.info(`Tanggal ${dateNum} Agustus: ${badge?.label}`, {
                        description: `Sesi: ${record.sessionTitle}`,
                        duration: 1500,
                      });
                    } else {
                      toast.info(`Tanggal ${dateNum} Agustus 2026`, {
                        description: "Tidak ada jadwal latihan di hari ini.",
                        duration: 1500,
                      });
                    }
                  }}
                  className={`relative h-10 sm:h-11 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer outline-none ${
                    record && badge
                      ? `${badge.bg} shadow-md font-black scale-100 hover:scale-105`
                      : "text-slate-600 hover:bg-slate-50"
                  } ${
                    isSelected ? "ring-2 ring-slate-900 ring-offset-2 scale-105 z-10 font-black" : ""
                  } ${
                    isToday ? "border-2 border-dashed border-sky-500 text-sky-600 font-black bg-sky-50/50" : ""
                  }`}
                >
                  <span>{dateNum}</span>
                </button>
              );
            })}
          </div>
          
          <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>💡 Rekapitulasi absensi latihan bulan berjalan.</span>
            <span className="text-sky-500 font-bold border border-sky-100 bg-sky-50 px-2 py-0.5 rounded-md">Hari ini: Tgl {todayDate}</span>
          </div>
        </div>
      </div>

      {/* BILAH NAVIGASI RESMI DARI DASHBOARD */}
      <MobileDock />
    </div>
  );
}
