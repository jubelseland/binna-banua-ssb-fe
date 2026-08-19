"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Bell,
  Trophy,
  CreditCard,
  Calendar,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

interface NotificationItem {
  id: string;
  title: string;
  category: string;
  time: string;
  content: string;
  icon: string;
  accentColor: "amber" | "rose" | "sky" | "emerald";
  targetRoute: string;
  actionLabel: string;
  isUnread: boolean;
}

export default function StudentNotificationsPage() {
  const router = useRouter();

  // STATE MANAGEMENT UNTUK 4 CONTOH NOTIFIKASI SPERTI YG DIMINTA
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "notif-turnamen",
      title: "Panggilan Squad Utama Turnamen",
      category: "🏆 Turnamen & Prestasi",
      time: "2 jam lalu",
      content: "Selamat! Imanda terpilih masuk ke dalam daftar roster 18 pemain utama untuk kompetisi GRIIS Road To Asia 2025. Harap mengecek rincian jadwal pertandingan dan mempersiapkan fisik dengan baik.",
      icon: "trophy",
      accentColor: "amber",
      targetRoute: "/binna-banua/turnamen",
      actionLabel: "Lihat Detail Turnamen",
      isUnread: true,
    },
    {
      id: "notif-spp",
      title: "Tagihan SPP Bulan Agustus 2026 Terbit",
      category: "💳 Keuangan & SPP",
      time: "Kemarin, 09:15 WIB",
      content: "Tagihan rutin SPP bulan Agustus untuk Kelas U-12 telah dirilis sebesar Rp 200.000. Mohon segera melunasi sebelum tanggal jatuh tempo pada 10 Agustus 2026 agar tidak terkena teguran sistem.",
      icon: "payment",
      accentColor: "rose",
      targetRoute: "/binna-banua/pembayaran",
      actionLabel: "Bayar SPP Sekarang",
      isUnread: true,
    },
    {
      id: "notif-jadwal",
      title: "Perubahan Lokasi Latihan KU-12 & KU-13",
      category: "⚽ Jadwal & Lapangan",
      time: "28 Agustus 2026",
      content: "Sesi latihan lapangan hari Senin depan dialihkan dari Lap. Jagorawi ke Stadion Pakansari (Cibinong) pukul 07:00 WIB dikarenakan ada perawatan rumput bulanan pada lapangan utama.",
      icon: "calendar",
      accentColor: "sky",
      targetRoute: "/binna-banua/jadwal",
      actionLabel: "Cek Agenda Lapangan",
      isUnread: false,
    },
    {
      id: "notif-raport",
      title: "Raport Evaluasi Semester 1 Telah Rilis",
      category: "📊 Raport & Penilaian",
      time: "25 Agustus 2026",
      content: "Coach Budi Santosa (Pelatih Kepala U-17) telah menyelesaikan rekapitulasi nilai fisik, kepribadian, dan teknik Imanda dengan predikat A (Rata-rata 8.39). Tekan untuk membaca ulasan pelatih.",
      icon: "raport",
      accentColor: "emerald",
      targetRoute: "/binna-banua/raport",
      actionLabel: "Buka Raport Evaluasi",
      isUnread: false,
    },
  ]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isUnread: false })));
    toast.success("Semua pengumuman & notifikasi ditandai sudah dibaca! ✔️");
  };

  const handleCardClick = (notif: NotificationItem) => {
    // Tandai sudah dibaca jika belum
    if (notif.isUnread) {
      setNotifications((prev) =>
        prev.map((item) => (item.id === notif.id ? { ...item, isUnread: false } : item))
      );
    }
    toast.success(`Membuka rute "${notif.actionLabel}"...`, { duration: 1200 });
    router.push(notif.targetRoute);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* TOP STICKY HEADER - CLEAN & UNCLUTTERED */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <button
              onClick={() => router.push("/binna-banua/dashboard/siswa")}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Notifikasi & Pengumuman
              </h1>
            </div>
          </div>

          {notifications.some((n) => n.isUnread) && (
            <button
              onClick={handleMarkAllRead}
              className="text-[11px] font-semibold text-sky-600 bg-sky-50 hover:bg-sky-100/80 active:scale-95 px-3 py-1.5 rounded-xl border border-sky-100 transition-all cursor-pointer shadow-2xs"
            >
              Tandai Dibaca
            </button>
          )}
        </div>
      </div>

      {/* WRAPPER KONTEN */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-4">
        
        {/* BANNER INFORMASI RINGKAS */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center justify-between shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 border border-sky-100/70">
              <Bell className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 block">Pusat Informasi Siswa</span>
              <span className="text-[11px] text-slate-500 font-normal block mt-0.5">
                Panggilan turnamen, jadwal, & status keuangan anak
              </span>
            </div>
          </div>

          <div className="bg-slate-100 text-slate-700 font-semibold text-xs px-2.5 py-1 rounded-xl">
            4 Info
          </div>
        </div>

        {/* DAFTAR 4 KARTU NOTIFIKASI YANG BERSIH & MODERN */}
        <div className="space-y-3.5 pt-1">
          {notifications.map((item) => {
            // Pengaturan warna pastel sejuk untuk tiap kategori
            let badgeStyle = "bg-sky-50 text-sky-700 border-sky-100";
            let iconBoxStyle = "bg-sky-50 text-sky-600 border-sky-100";
            let IconComponent = Calendar;

            if (item.accentColor === "amber") {
              badgeStyle = "bg-amber-50 text-amber-700 border-amber-200/80";
              iconBoxStyle = "bg-amber-50 text-amber-600 border-amber-200/60";
              IconComponent = Trophy;
            } else if (item.accentColor === "rose") {
              badgeStyle = "bg-rose-50 text-rose-700 border-rose-100";
              iconBoxStyle = "bg-rose-50 text-rose-600 border-rose-100";
              IconComponent = CreditCard;
            } else if (item.accentColor === "emerald") {
              badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-100";
              iconBoxStyle = "bg-emerald-50 text-emerald-600 border-emerald-100";
              IconComponent = BarChart3;
            }

            return (
              <div
                key={item.id}
                onClick={() => handleCardClick(item)}
                className={`bg-white rounded-[22px] p-5 transition-all duration-200 cursor-pointer group border relative overflow-hidden ${
                  item.isUnread
                    ? "border-sky-300/80 shadow-sm bg-gradient-to-br from-white via-white to-sky-50/15"
                    : "border-slate-200/70 hover:border-slate-300 shadow-[0_2px_10px_rgba(0,0,0,0.02)]"
                }`}
              >
                {/* PENANDA TITIK BELUM DIBACA */}
                {item.isUnread && (
                  <span className="absolute top-4 right-4 w-2.5 h-2.5 rounded-full bg-sky-500 ring-4 ring-sky-500/10 animate-pulse" />
                )}

                {/* HEADER KARTU: KATEGORI & WAKTU */}
                <div className="flex items-center justify-between text-xs pr-4 mb-3">
                  <span className={`px-2.5 py-0.5 rounded-lg font-semibold text-[11px] border ${badgeStyle}`}>
                    {item.category}
                  </span>
                  <span className="text-[11px] text-slate-400 font-normal">{item.time}</span>
                </div>

                {/* BODY KARTU: IKON & ISI TEKS */}
                <div className="flex items-start space-x-3.5 pt-0.5">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 border transition-transform group-hover:scale-105 ${iconBoxStyle}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>

                  <div className="flex flex-col min-w-0 pr-1">
                    <h3 className="text-sm sm:text-base font-bold text-slate-800 group-hover:text-sky-600 transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 font-normal mt-1 leading-relaxed line-clamp-3">
                      {item.content}
                    </p>

                    {/* TOMBOL ACTION SINGKAT */}
                    <div className="flex items-center space-x-1 text-xs font-semibold text-sky-600 mt-3.5 group-hover:underline">
                      <span>{item.actionLabel}</span>
                      <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </div>

              </div>
            );
          })}
        </div>

        {/* CATATAN KEAMANAN INFORMASI */}
        <div className="pt-2 flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Seluruh pemberitahuan diperbarui secara langsung oleh sistem sekolah.</span>
        </div>

      </div>

      {/* BILAH NAVIGASI RESMI DI BAWAH */}
      <MobileDock />
    </div>
  );
}
