"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  ShieldAlert,
  Info,
} from "lucide-react";
import { PelanggaranCard, DisciplinaryRecord } from "@/components/cards/PelanggaranCard";

export default function StudentViolationPage() {
  const router = useRouter();

  // State akordion yang sedang terbuka (default terbuka untuk item pertama agar langsung terlihat rincian cantiknya)
  const [expandedId, setExpandedId] = useState<string | null>("p-1");

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  // DATA DUMMY (MENGAMBIL REFERENSI FOTO & DIPERTEMUKAN DATA KEDUA YG RELATIF)
  const records: DisciplinaryRecord[] = [
    {
      id: "p-1",
      no: 1,
      date: "03-03-24",
      title: "Berkelahi dengan teman",
      ssbName: "SSB Binna Banua",
      severity: "Sedang",
      sanction: "Teguran Lisan",
      issuer: "Poniman Sudjatmiko",
      advice: "Jangan suka bercanda saat latihan",
    },
    {
      id: "p-2",
      no: 2,
      date: "15-01-24",
      title: "Terlambat hadir latihan rutin > 20 menit",
      ssbName: "SSB Binna Banua",
      severity: "Ringan",
      sanction: "Push-up 15x & Lari tambahan 2 putaran lapangan",
      issuer: "Coach Budi Santoso",
      advice: "Datang minimal 15 menit sebelum peluit ditiup untuk pemanasan mandiri dan menjaga disiplin tim",
    },
  ];

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-24">
      {/* STICKY TOP HEADER - TITLE ONLY (TANPA SUBTITLE AGAR RINGKAS & BERSIH) */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.push("/binna-banua/dashboard/siswa")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">
              Catatan Kedisiplinan & Sanksi
            </h1>
          </div>
        </div>
      </div>

      {/* WRAPPER KONTEN UTAMA */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        
        {/* HERO STATUS KARTU EVALUASI SIKAP */}
        <div className="bg-white border border-slate-100 rounded-[24px] p-5 shadow-sm relative overflow-hidden space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0 border border-amber-200/60 shadow-2xs">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                  Status • Dalam Pembinaan
                </span>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate">
                  Buku Catatan Sikap Atlet
                </h2>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 font-normal leading-relaxed border-t border-slate-100 pt-3">
            Riwayat kedisiplinan ini diisi langsung oleh <strong>Pelatih & Admin SSB</strong> sebagai sarana evaluasi dan pembinaan akhlak agar seluruh atlet muda selalu menjunjung tinggi tata krama dan <em>Fair Play</em>.
          </p>

          <div className="grid grid-cols-2 gap-2.5 bg-slate-50 p-2.5 rounded-2xl border border-slate-100 text-center">
            <div className="bg-white p-2.5 rounded-xl border border-slate-100/80 shadow-2xs">
              <span className="block text-sm sm:text-base font-bold text-slate-800">2 Catatan</span>
              <span className="text-[11px] text-slate-400 font-medium">Total Terdaftar</span>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-slate-100/80 shadow-2xs">
              <span className="block text-sm sm:text-base font-bold text-emerald-600">Baik</span>
              <span className="text-[11px] text-slate-400 font-medium">Tingkat Sikap Umum</span>
            </div>
          </div>
        </div>

        {/* SECTION DAFTAR RIWAYAT PELANGGARAN (ACCORDION CARDS) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-1">
            <span>Daftar Catatan & Sanksi</span>
            <span>Diupdate Admin SSB</span>
          </div>

          <div className="space-y-3">
            {records.map((item) => {
              const isExpanded = expandedId === item.id;
              return (
                <PelanggaranCard
                  key={item.id}
                  item={item}
                  isExpanded={isExpanded}
                  onToggle={toggleExpand}
                />
              );
            })}
          </div>

          {/* INFORMASI FOOTER */}
          <div className="bg-slate-100/80 rounded-2xl p-4 text-center mt-6 border border-slate-200/50">
            <Info className="w-4 h-4 text-slate-400 mx-auto mb-1" />
            <p className="text-[11px] text-slate-500 leading-normal">
              Jika terdapat kekeliruan pencatatan atau membutuhkan konsultasi khusus terkait pembinaan siswa, orang tua dapat menemui <strong>Staff Pembimbing Kelas</strong> atau Pelatih Utama saat jadwal latihan.
            </p>
          </div>
        </div>

      </div>

      {/* BILAH NAVIGASI BAWAH (DOCK) */}
      <MobileDock />
    </div>
  );
}
