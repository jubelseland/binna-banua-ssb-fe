"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ClipboardCheck,
  CreditCard,
  Trophy,
  BarChart3,
  AlertTriangle,
  Info,
  Presentation,
  CalendarDays,
  Award,
  Calendar,
  ChevronRight,
  FileText,
} from "lucide-react";

export default function StudentDashboardPage() {
  const router = useRouter();

  const handleItemClick = (title: string) => {
    // Jika tombol berkaitan dengan Raport atau Evaluasi, arahkan ke rute raport!
    if (title.includes("Raport") || title.includes("Evaluasi") || title.includes("Nilai")) {
      toast.success("Membuka Raport Evaluasi Pemain...", { duration: 1200 });
      router.push("/binna-banua/raport");
      return;
    }

    // Jika tombol berkaitan dengan Absensi atau Kehadiran, arahkan ke rute absensi!
    if (title === "Absensi" || title.includes("Kehadiran")) {
      toast.success("Membuka Rekap Absensi Latihan...", { duration: 1200 });
      router.push("/binna-banua/absensi");
      return;
    }

    // Jika tombol berkaitan dengan Izin atau Sakit, arahkan ke rute izin!
    if (title.includes("Izin") || title.includes("Sakit") || title.includes("Ketidakhadiran")) {
      toast.success("Membuka Portal Pengajuan Izin Latihan...", { duration: 1200 });
      router.push("/binna-banua/izin");
      return;
    }

    // Jika tombol yang di-klik berkaitan dengan SPP, Transaksi, atau Tagihan, arahkan ke rute pembayaran!
    if (title.includes("SPP") || title.includes("Transaksi") || title.includes("Pembayaran")) {
      toast.success("Membuka Portal Pembayaran...", { duration: 1200 });
      router.push("/binna-banua/pembayaran");
      return;
    }

    // Jika tombol berkaitan dengan Turnamen, Tournament, atau Prestasi, arahkan ke rute turnamen!
    if (title.includes("Turnamen") || title.includes("Tournament") || title.includes("Prestasi")) {
      toast.success("Membuka Daftar Turnamen & Prestasi...", { duration: 1200 });
      router.push("/binna-banua/turnamen");
      return;
    }

    // Jika tombol berkaitan dengan Jadwal atau Latihan, arahkan ke rute jadwal!
    if (title.includes("Jadwal") || title.includes("Latihan") || title.includes("Materi")) {
      toast.success("Membuka Jadwal & Materi Latihan...", { duration: 1200 });
      router.push("/binna-banua/jadwal");
      return;
    }

    // Jika tombol berkaitan dengan Kelas atau Kelompok, arahkan ke rute kelas!
    if (title.includes("Kelas") || title.includes("Kelompok")) {
      toast.success("Membuka Daftar Kelas & Pembimbing...", { duration: 1200 });
      router.push("/binna-banua/kelas");
      return;
    }

    // Jika tombol berkaitan dengan Profil SSB, arahkan ke rute profil-ssb!
    if (title.includes("Profil") || title.includes("SSB")) {
      toast.success("Membuka Profil Resmi SSB...", { duration: 1200 });
      router.push("/binna-banua/profil-ssb");
      return;
    }

    // Jika tombol berkaitan dengan Pelanggaran atau Sanksi, arahkan ke rute pelanggaran!
    if (title.includes("Pelanggaran") || title.includes("Sanksi")) {
      toast.success("Membuka Catatan Kedisiplinan & Sanksi...", { duration: 1200 });
      router.push("/binna-banua/pelanggaran");
      return;
    }

    toast.success(`Menu "${title}" Ditekan!`, {
      description: "Untuk saat ini berfokus pada eksplorasi antarmuka Beranda, Pembayaran, Akun, dan Absensi.",
      duration: 2500,
    });
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-white text-slate-800">
      {/* HEADER GRADIENT AREA */}
      <div className="relative bg-[#0D47A1] pt-10 px-5 pb-20 text-white overflow-hidden rounded-b-[28px] shadow-sm">
        {/* Dekorasi background halus */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-8 top-1/2 w-40 h-40 bg-white/5 rounded-full blur-xl pointer-events-none" />

        {/* Top Header Row */}
        <div className="flex items-center justify-between z-10 relative mb-6 gap-2">
          {/* Logo & SSB Name */}
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-emerald-400 to-yellow-400 p-0.5 shadow-md flex items-center justify-center overflow-hidden flex-shrink-0">
              <img src="/bb.png" alt="Logo SSB Binna Banua" className="w-full h-full object-cover rounded-full bg-white" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-xs sm:text-sm tracking-wide leading-tight drop-shadow truncate">
                SSB Binna Banua
              </span>
              <span className="text-[9px] sm:text-[10px] text-sky-100 font-medium opacity-90 truncate">
                Academy Player Portal
              </span>
            </div>
          </div>

          {/* User Profile Right */}
          <div className="flex items-center space-x-2 sm:space-x-2.5 flex-shrink-0">
            <div className="flex flex-col items-end">
              <span className="font-bold text-xs sm:text-sm leading-tight text-white drop-shadow">
                Imanda
              </span>
              <button
                onClick={() => handleItemClick("Membership Premium")}
                className="mt-0.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center shadow-sm transition-all whitespace-nowrap"
              >
                <span>Premium &gt;</span>
              </button>
            </div>
            {/* Avatar */}
            <div
              onClick={() => router.push("/binna-banua/dashboard/akun")}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 border-white shadow-md overflow-hidden bg-sky-200 flex items-center justify-center flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
              title="Buka Akun Profil"
            >
              <img src="/agim.png" alt="Avatar Profil" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>

        {/* TOURNAMENT BANNER POSTER (MURNI TANPA BALOK HITAM) */}
        <div className="relative z-10 w-full rounded-2xl overflow-hidden shadow-md border border-white/20 mt-2">
          <img
            src="/poster1.jpg"
            alt="Poster Turnamen Resmi"
            className="w-full h-auto block"
          />
        </div>
      </div>

      {/* FLOATING STATS SUMMARY CARD */}
      <div className="-mt-14 px-5 z-20 relative mb-6">
        <div className="w-full bg-white rounded-2xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-slate-100 flex items-center justify-between">
          {/* Tingkat Kehadiran */}
          <div
            onClick={() => handleItemClick("Detail Kehadiran")}
            className="flex items-center space-x-3 flex-1 pl-1 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-xl shadow-sm border border-sky-100 group-hover:scale-105 transition-transform">
              <Award className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-slate-400 leading-tight">
                Tingkat Kehadiran
              </span>
              <span className="text-base font-black text-slate-800 tracking-tight leading-tight">
                95.0%
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                ↑ 90.0% di Aug-23
              </span>
            </div>
          </div>

          {/* Vertical Divider */}
          <div className="h-10 w-px bg-slate-100 mx-2" />

          {/* Tunggakan SPP */}
          <div
            onClick={() => handleItemClick("Status SPP & Pembayaran")}
            className="flex items-center space-x-3 flex-1 pr-1 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-xl shadow-sm border border-sky-100 group-hover:scale-105 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-slate-400 leading-tight">
                Tunggakan SPP
              </span>
              <span className="text-base font-black text-slate-800 tracking-tight leading-tight">
                Rp 350.000
              </span>
              <span className="text-[10px] text-amber-600 font-semibold mt-0.5">
                • 2 Tagihan Aktif
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION MENU TERPADU */}
      <div className="px-5 mb-8">
        <h3 className="text-base font-bold text-slate-800 mb-3.5">
          Menu
        </h3>
        <div className="grid grid-cols-4 gap-y-6 gap-x-2 text-center">
          {[
            { label: "Absensi", icon: ClipboardCheck, color: "text-orange-500" },
            { label: "Izin", icon: FileText, color: "text-blue-600" },
            { label: "SPP", icon: CreditCard, color: "text-sky-500" },
            { label: "Turnamen", icon: Trophy, color: "text-amber-500" },
            { label: "Raport", icon: BarChart3, color: "text-emerald-500" },
            { label: "Kelas", icon: Presentation, color: "text-orange-500" },
            { label: "Profil SSB", icon: Info, color: "text-sky-600" },
            { label: "Pelanggaran", icon: AlertTriangle, color: "text-red-500" },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                onClick={() => handleItemClick(item.label)}
                className="flex flex-col items-center group cursor-pointer"
              >
                <div className="w-13 h-13 sm:w-14 sm:h-14 bg-sky-50/90 hover:bg-sky-100/80 active:scale-95 transition-all duration-150 rounded-[20px] flex items-center justify-center shadow-[0_2px_8px_rgba(2,132,199,0.06)] border border-sky-100 mb-1.5">
                  <Icon className={`w-6 h-6 ${item.color} transition-transform duration-200 group-hover:scale-110`} />
                </div>
                <span className="text-[12px] font-semibold text-slate-700 leading-tight">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
