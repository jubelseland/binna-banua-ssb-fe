"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { Trophy, ArrowLeft, Sparkles, X, Activity, User, Target, Crown, Calendar, MapPin, Users, Building2, ChevronRight, Medal } from "lucide-react";
import { TurnamenCard, TournamentItem } from "@/components/cards/TurnamenCard";

export default function StudentTournamentPage() {
  const router = useRouter();

  // STATE MANAGEMENT UNTUK MULTI-VIEW
  const [currentView, setCurrentView] = useState<"list" | "detail">("list");
  const [selectedTournament, setSelectedTournament] = useState<TournamentItem | null>(null);

  // DATA DUMMY RINGKAS (2 TURNAMEN UTAMA)
  const tournaments: TournamentItem[] = [
    {
      id: "t-1",
      title: "GRIIS Road To Asia 2025",
      date: "30 September 2025",
      ku: "KU-15",
      achievement: "🥇 Juara 1 (Champions)",
      achievementType: "gold",
      teamName: "Binna Banua Squad A",
      location: "Stadion Pakansari, Bogor",
      organizer: "GRIIS Football Federation & PSSI",
      category: "Turnamen Internasional Youth",
      stats: "6 Pertandingan • 4 Gol • 3 Assist (Starter Utama)",
    },
    {
      id: "t-2",
      title: "Anniv SSB Maja Raya Cup",
      date: "27 Agustus 2025",
      ku: "KU-13",
      achievement: "🥈 Juara 2 (Runner-Up)",
      achievementType: "silver",
      teamName: "Binna Banua FC",
      location: "Maja Raya Sports Center, Lebaksatu",
      organizer: "ASPROV PSSI Banten & SSB Maja",
      category: "Kejuaraan Antar SSB Jawa-Bali",
      stats: "5 Pertandingan • 2 Gol • 1 Assist",
    },
  ];

  // AKSI KLIK
  const handleOpenDetail = (item: TournamentItem) => {
    setSelectedTournament(item);
    setCurrentView("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    if (currentView === "detail") {
      setCurrentView("list");
      return;
    }
    router.push("/binna-banua/dashboard/siswa");
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* TOP STICKY HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <button
              onClick={handleBack}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {currentView === "list" ? "Riwayat Turnamen & Prestasi" : "Detail Prestasi"}
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* WRAPPER KONTEN */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        
        {/* ========================================================= */}
        {/* VIEW 1: DAFTAR TURNAMEN & PRESTASI (CLEAN LIST) */}
        {/* ========================================================= */}
        {currentView === "list" && (
          <div className="space-y-5 animate-in slide-in-from-left-4 fade-in duration-200">
            
            {/* HERO PROSPECT CARD */}
            <div className="relative w-full rounded-[24px] bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 p-6 text-white shadow-sm overflow-hidden">
              <div className="absolute -right-6 -bottom-6 w-40 h-40 bg-amber-500/15 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute top-0 right-4 opacity-10 pointer-events-none transform translate-y-2">
                <Trophy className="w-40 h-40 text-amber-400" />
              </div>

              <div className="relative z-10 flex flex-col justify-between h-full space-y-4">
                <div>
                  <div className="inline-flex items-center space-x-1.5 bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 rounded-full text-[11px] font-semibold text-emerald-300 uppercase tracking-wider mb-3">
                    <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
                    <span>Status Atlet • Squad Utama</span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight drop-shadow">
                    Elite Prospect Player
                  </h2>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
                  <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                    <span className="block text-base font-bold text-amber-400">🏆 2</span>
                    <span className="text-[10px] text-slate-300 font-medium">Trophies</span>
                  </div>
                  <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                    <span className="block text-base font-bold text-emerald-400">⚽ 6</span>
                    <span className="text-[10px] text-slate-300 font-medium">Total Gol</span>
                  </div>
                  <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                    <span className="block text-base font-bold text-sky-400">🔥 100%</span>
                    <span className="text-[10px] text-slate-300 font-medium">Active Rate</span>
                  </div>
                </div>
              </div>
            </div>

            {/* LIST TURNAMEN YG BERSIH */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400 px-1">
                <span>Daftar Turnamen</span>
                <span>2 Terverifikasi</span>
              </div>

              {tournaments.map((item) => (
                <TurnamenCard 
                  key={item.id} 
                  item={item as TournamentItem} 
                  onClick={handleOpenDetail} 
                />
              ))}
            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: DETAIL PRESTASI */}
        {/* ========================================================= */}
        {currentView === "detail" && selectedTournament && (
          <div className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-200">
            
            {/* HERO TROPHY & POSTER CARD */}
            <div className="bg-white border border-slate-100 rounded-[24px] p-5 text-center shadow-sm relative overflow-hidden">
              {selectedTournament.id === "t-1" ? (
                <div className="rounded-2xl overflow-hidden shadow-xs border border-slate-200 mb-4 w-full">
                  <img src="/poster1.jpg" alt="Poster Turnamen" className="w-full h-auto block mx-auto" />
                </div>
              ) : (
                <div className="w-20 h-20 bg-gradient-to-tr from-amber-400 to-amber-200 rounded-3xl mx-auto flex items-center justify-center shadow-md shadow-amber-500/20 border-4 border-amber-50 mb-4 transform hover:scale-105 transition-transform">
                  <Trophy className="w-10 h-10 text-slate-900" />
                </div>
              )}

              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {selectedTournament.title}
              </h2>

              <div className="mt-2">
                <span className="inline-block bg-amber-50 text-amber-700 font-semibold text-xs sm:text-sm px-4 py-1.5 rounded-full border border-amber-200/80 shadow-2xs">
                  {selectedTournament.achievement}
                </span>
              </div>

              <p className="text-xs text-slate-500 font-normal mt-3">
                Terdaftar resmi pada database prestasi <strong className="text-slate-700 font-semibold">SSB Binna Banua</strong>.
              </p>
            </div>

            {/* STACKED ATTRIBUTES LIST */}
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-400 px-1">
                Spesifikasi & Informasi Kompetisi
              </div>

              {/* Box 1: Tingkat & Kategori */}
              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center flex-shrink-0">
                  <Medal className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">Kategori Kompetisi</span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">{selectedTournament.category}</span>
                </div>
              </div>

              {/* Box 2: Kelompok Umur & Tim */}
              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">Kelompok Umur & Squad</span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">{selectedTournament.ku} • {selectedTournament.teamName}</span>
                </div>
              </div>

              {/* Box 3: Penyelenggara */}
              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">Penyelenggara / Federasi</span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">{selectedTournament.organizer}</span>
                </div>
              </div>

              {/* Box 4: Lokasi */}
              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">Lokasi Stadion / Turnamen</span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">{selectedTournament.location}</span>
                </div>
              </div>

              {/* Box 5: Tanggal */}
              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center flex-shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">Tanggal pelaksanaan</span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">{selectedTournament.date}</span>
                </div>
              </div>

              {/* Box 6: Statistik Individu Pemain */}
              <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center space-x-3.5 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-900 flex items-center justify-center flex-shrink-0 font-bold">
                  ⚽
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-amber-400 uppercase block tracking-wider">Catatan Performa Individu</span>
                  <span className="text-sm font-semibold text-white mt-0.5 block">{selectedTournament.stats}</span>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-center text-slate-400 italic pt-2">
              Gunakan tombol panah kiri di puncak layar untuk kembali.
            </div>

          </div>
        )}

      </div>

      {/* BILAH NAVIGASI BAWAH RESMI */}
      <MobileDock />
    </div>
  );
}
