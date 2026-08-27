"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { 
  Bell, 
  ClipboardCheck, 
  FileText, 
  AlertTriangle, 
  LineChart, 
  Users,
  CalendarDays,
  Megaphone,
  BookOpen,
  TrendingUp,
  MapPin,
  BarChart3
} from "lucide-react";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { toast } from "sonner";

export default function TeacherDashboardPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user);
  const userName = user?.name || "Budi Wijaya";

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* 1. HEADER (Gradient Biru) */}
      <div className="relative bg-[#0D47A1] rounded-b-[40px] px-6 pt-10 pb-12 overflow-hidden shadow-lg border-b border-[#0D47A1]/50">
        {/* Dekorasi Background */}
        <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute top-20 -left-12 w-40 h-40 bg-blue-400/20 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            {/* Avatar */}
            <div className="relative w-14 h-14 rounded-full bg-white p-0.5 shadow-md">
              <div className="w-full h-full rounded-full overflow-hidden bg-slate-200">
                <img 
                  src={user?.avatar || "/agim.png"} 
                  alt="Avatar Pelatih" 
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            {/* Greeting */}
            <div>
              <p className="text-blue-100 text-xs font-medium mb-0.5">Selamat pagi,</p>
              <h1 className="text-white text-xl font-bold tracking-tight">{userName.startsWith('Coach') ? userName : `Coach ${userName.split(' ')[0]}`}</h1>
            </div>
          </div>
          {/* Notification Bell */}
          <div className="relative">
            <button 
              onClick={() => router.push("/pelatih/notifikasi")}
              className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center border border-white/20 text-white hover:bg-white/20 transition-colors"
            >
              <Bell className="w-5 h-5" />
            </button>
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-blue-600 flex items-center justify-center text-[8px] font-bold text-white">
              3
            </span>
          </div>
        </div>

        {/* Floating Role Card */}
        <div className="mt-6 relative z-10">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/20 flex flex-col shadow-inner">
            <div className="flex items-center text-blue-100 text-xs font-medium space-x-2 mb-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Spesialisasi Latihan</span>
            </div>
            <div className="flex space-x-2 mb-3">
              <span className="bg-blue-500/40 px-3 py-1 rounded-full text-[11px] font-semibold text-white border border-blue-400/30">
                Taktikal
              </span>
              <span className="bg-blue-500/40 px-3 py-1 rounded-full text-[11px] font-semibold text-white border border-blue-400/30">
                Fisik
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-white/10">
              <span className="text-[10px] text-blue-200 uppercase font-bold tracking-wider">Pelatih Kepala</span>
              <span className="text-white font-extrabold text-sm">KU-17 & KU-15</span>
            </div>
          </div>
        </div>
      </div>

      {/* BODY CONTENT - Pulled up to overlap with header */}
      <div className="px-5 -mt-6 relative z-20 space-y-6">
        
        {/* 2. QUICK ACTIONS */}
        <div className="bg-white rounded-[24px] p-5 shadow-sm border border-slate-100">
          <h2 className="text-[13px] font-bold text-slate-800 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-4 gap-2">
            <button className="flex flex-col items-center group cursor-pointer" onClick={() => router.push("/pelatih/absensi")}>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 mb-2 group-hover:bg-blue-100 transition-colors">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-slate-600 text-center leading-tight">Absensi<br/>Pemain</span>
            </button>
            <button className="flex flex-col items-center group cursor-pointer" onClick={() => router.push("/pelatih/izin")}>
              <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-500 mb-2 group-hover:bg-orange-100 transition-colors">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-slate-600 text-center leading-tight">Izin<br/>Pemain</span>
            </button>
            <button className="flex flex-col items-center group cursor-pointer" onClick={() => toast.info("Fitur Susun Formasi segera hadir!", { position: "top-center" })}>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 mb-2 group-hover:bg-indigo-100 transition-colors">
                <LineChart className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-slate-600 text-center leading-tight">Susun<br/>Formasi</span>
            </button>
            <button className="flex flex-col items-center group cursor-pointer" onClick={() => toast.info("Fitur Laporan Cedera segera hadir!", { position: "top-center" })}>
              <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500 mb-2 group-hover:bg-rose-100 transition-colors">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-slate-600 text-center leading-tight">Laporan<br/>Cedera</span>
            </button>
          </div>
        </div>

        {/* 3. BANNER */}
        <div className="rounded-[24px] overflow-hidden shadow-sm relative h-36 border border-slate-100">
          <img src="/poster1.jpg" alt="Banner Pelatih" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent flex flex-col justify-end p-4">
            <span className="bg-red-500/90 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full w-max mb-1.5 backdrop-blur-sm border border-red-400">
              Live Update
            </span>
            <p className="text-white text-sm font-semibold leading-snug">Persiapan Piala Gubernur KU-17</p>
          </div>
        </div>

        {/* 4. RINGKASAN HARI INI */}
        <div>
          <h2 className="text-sm font-bold text-slate-800 mb-3 px-1">Statistik Skuad</h2>
          <div className="grid grid-cols-2 gap-3">
            {/* Total Skuad Card (Clean White) */}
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
                <p className="text-[11px] font-semibold text-slate-500 mt-1">Total Skuad Aktif</p>
              </div>
              <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-blue-500 to-transparent opacity-30" />
            </div>

            {/* Pemain Hadir Card (Tactical Dark) */}
            <div className="bg-slate-900 rounded-[24px] p-4 text-white border border-slate-800 shadow-md relative overflow-hidden">
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_#ffffff_1px,_transparent_1px)] bg-[length:12px_12px]" />
              
              <div className="relative z-10 flex justify-between items-start mb-2">
                <div className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10">
                  <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="bg-emerald-500/20 text-emerald-400 text-[9px] font-bold px-2 py-1 rounded-md border border-emerald-500/30">
                  Target: 80%
                </span>
              </div>
              <div className="relative z-10 mt-3 flex items-end justify-between">
                <div>
                  <h3 className="text-3xl font-black tracking-tight leading-none">27</h3>
                  <p className="text-[11px] font-medium text-slate-400 mt-1">Pemain Hadir</p>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-emerald-400">85%</span>
                </div>
              </div>
              <div className="relative z-10 w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-emerald-400 rounded-full" style={{ width: '85%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* 5. JADWAL MELATIH */}
        <div>
          <div className="flex items-center justify-between px-1 mb-3">
            <h2 className="text-sm font-bold text-slate-800">Itinerary Melatih</h2>
            <button className="text-[11px] font-bold text-blue-600 hover:text-blue-800">Ubah Jadwal</button>
          </div>
          <div className="relative pl-5">
            {/* Garis vertikal timeline */}
            <div className="absolute left-[7px] top-2 bottom-4 w-0.5 bg-slate-200" />
            
            {/* Item 1 */}
            <div className="relative bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
              <div className="absolute top-4 -left-[19px] w-4 h-4 bg-blue-50 rounded-full border-[3px] border-white flex items-center justify-center shadow-sm">
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
              </div>
              <div className="flex justify-between items-start">
                <div>
                  <span className="inline-flex items-center justify-center bg-blue-50 text-blue-700 text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider mb-1.5 border border-blue-100">KU-15</span>
                  <h3 className="text-[13px] font-bold text-slate-800 leading-tight">Latihan Fisik & Stamina</h3>
                </div>
                <div className="bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg text-center min-w-[50px]">
                  <span className="block text-[11px] font-extrabold text-slate-700">15:00</span>
                  <span className="block text-[9px] font-medium text-slate-400">16:30</span>
                </div>
              </div>
              <div className="mt-3 flex items-center space-x-3 text-[10px] font-medium text-slate-500">
                <div className="flex items-center">
                  <MapPin className="w-3 h-3 mr-1 text-slate-400" /> Lapangan Utama
                </div>
                <div className="flex items-center">
                  <Users className="w-3 h-3 mr-1 text-slate-400" /> 18 Pemain
                </div>
              </div>
            </div>
            
            {/* Item 2 */}
            <div className="relative bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
              <div className="absolute top-4 -left-[19px] w-4 h-4 bg-orange-50 rounded-full border-[3px] border-white flex items-center justify-center shadow-sm">
                <div className="w-1.5 h-1.5 bg-orange-500 rounded-full" />
              </div>
              <div className="flex justify-between items-start">
                <div>
                  <span className="inline-flex items-center justify-center bg-orange-50 text-orange-700 text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider mb-1.5 border border-orange-100">KU-17</span>
                  <h3 className="text-[13px] font-bold text-slate-800 leading-tight">Taktikal Menyerang</h3>
                </div>
                <div className="bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg text-center min-w-[50px]">
                  <span className="block text-[11px] font-extrabold text-slate-700">16:30</span>
                  <span className="block text-[9px] font-medium text-slate-400">18:00</span>
                </div>
              </div>
              <div className="mt-3 flex items-center space-x-3 text-[10px] font-medium text-slate-500">
                <div className="flex items-center">
                  <MapPin className="w-3 h-3 mr-1 text-slate-400" /> Lapangan B
                </div>
                <div className="flex items-center">
                  <Users className="w-3 h-3 mr-1 text-slate-400" /> 22 Pemain
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 6. PERSETUJUAN IZIN */}
        <div>
          <div className="flex items-center justify-between px-1 mb-3">
            <h2 className="text-sm font-bold text-slate-800">Riwayat Izin Terbaru</h2>
            <button className="text-[11px] font-bold text-blue-600 hover:text-blue-800" onClick={() => router.push('/pelatih/izin')}>Lihat Semua</button>
          </div>
          <div className="space-y-3">
            <div className="bg-gradient-to-r from-emerald-50 to-white rounded-[24px] p-4 border border-emerald-100 shadow-sm relative cursor-pointer" onClick={() => router.push('/pelatih/izin')}>
              <span className="absolute top-4 right-4 bg-emerald-500 text-white text-[9px] font-bold px-2 py-1 rounded-md uppercase tracking-wider shadow-sm">
                Disetujui
              </span>
              <h3 className="text-[13px] font-bold text-slate-800 mb-1">Andi Pratama (KU-15)</h3>
              <p className="text-[11px] text-slate-600 mb-2.5 pr-16 leading-relaxed">Demam tinggi dan dianjurkan istirahat oleh dokter klinik.</p>
              <p className="text-[10px] font-medium text-slate-400 flex items-center">
                <CalendarDays className="w-3 h-3 mr-1.5 text-emerald-500" /> 28 Apr - 29 Apr 2026
              </p>
            </div>
          </div>
        </div>

        {/* 7. PENGUMUMAN TERBARU */}
        <div>
          <h2 className="text-sm font-bold text-slate-800 mb-3 px-1">Pengumuman Terbaru</h2>
          <div className="bg-white rounded-[24px] p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex items-start space-x-3.5 mb-6">
            <div className="w-10 h-10 rounded-[14px] bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[12px] font-bold text-slate-800">Briefing Pelatih Mingguan</h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed pr-2">
                Dimohon seluruh pelatih kepala untuk hadir di ruang rapat utama hari Jumat pukul 13:00 untuk evaluasi program.
              </p>
              <p className="text-[9px] font-bold text-slate-400 mt-2.5 tracking-wide">29 APRIL 2026</p>
            </div>
          </div>
        </div>

      </div>

      {/* MOBILE DOCK (Fixed) */}
      <MobileDock />
    </div>
  );
}
