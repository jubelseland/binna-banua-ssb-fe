"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { RaportCard, ReportItem, ReportStats } from "@/components/cards/RaportCard";

export default function StudentReportCardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"kepribadian" | "fisik" | "teknik">("kepribadian");

  // DATA KATEGORI 1: KEPRIBADIAN
  const kepribadianData: ReportItem[] = [
    { materi: "Rasa Menghormati", bobot: 3, nilai: 9 },
    { materi: "Kedisiplinan", bobot: 3, nilai: 8 },
    { materi: "Etika & Sopan Santun", bobot: 3, nilai: 9 },
    { materi: "Kerja Sama Tim", bobot: 2, nilai: 8 },
    { materi: "Kepemimpinan (Leadership)", bobot: 1, nilai: 9 },
    { materi: "Komunikasi di Lapangan", bobot: 2, nilai: 8 },
    { materi: "Motivasi & Semangat", bobot: 2, nilai: 7 },
    { materi: "Percaya Diri", bobot: 1, nilai: 8 },
    { materi: "Konsentrasi Latihan", bobot: 1, nilai: 9 },
    { materi: "Komitmen", bobot: 1, nilai: 8 },
    { materi: "Kontrol Diri (Emosi)", bobot: 1, nilai: 7 },
    { materi: "Kehadiran & Ketepatan Waktu", bobot: 2, nilai: 8 },
  ];

  // DATA KATEGORI 2: FISIK, PSIKOLOGI & KOGNITIF
  const fisikData: ReportItem[] = [
    { materi: "Ketahanan Fisik (Endurance)", bobot: 3, nilai: 8 },
    { materi: "Kecepatan (Speed & Sprint)", bobot: 3, nilai: 9 },
    { materi: "Kelincahan & Agility", bobot: 2, nilai: 8 },
    { materi: "Kekuatan Body Balance", bobot: 2, nilai: 8 },
    { materi: "Pengambilan Keputusan (Decision Making)", bobot: 3, nilai: 8 },
    { materi: "Visi Bermain & Ruang", bobot: 2, nilai: 9 },
  ];

  // DATA KATEGORI 3: TEKNIK & TAKTIKAL SEPAK BOLA
  const teknikData: ReportItem[] = [
    { materi: "Passing & Akurasi Operan", bobot: 3, nilai: 9 },
    { materi: "Ball Control & First Touch", bobot: 3, nilai: 9 },
    { materi: "Dribbling & Melewati Lawan", bobot: 2, nilai: 8 },
    { materi: "Shooting & Finishing Gawang", bobot: 3, nilai: 9 },
    { materi: "Positional Awareness (Posisi)", bobot: 2, nilai: 8 },
  ];

  const calculateStats = (data: ReportItem[]) => {
    let totalBobot = 0;
    let totalAkumulasi = 0;
    data.forEach((item) => {
      totalBobot += item.bobot;
      totalAkumulasi += item.bobot * item.nilai;
    });
    const rataRata = (totalAkumulasi / totalBobot).toFixed(2);
    return { totalBobot, totalAkumulasi, rataRata };
  };

  const currentData =
    activeTab === "kepribadian"
      ? kepribadianData
      : activeTab === "fisik"
        ? fisikData
        : teknikData;

  const currentStats = calculateStats(currentData);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-32 select-none font-sans">
      {/* HEADER TOP BAR */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center justify-between">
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
              Raport Evaluasi
            </h1>
          </div>
        </div>
      </div>

      {/* CONTENT WRAPPER */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        {/* HERO PLAYER IDENTITY CARD */}
        <div className="relative bg-gradient-to-br from-sky-500 via-sky-400 to-blue-600 rounded-[24px] p-5 text-white shadow-sm overflow-hidden">
          <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-white/15 rounded-full blur-xl pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center space-x-3.5">
              <div className="w-16 h-16 rounded-full bg-white p-0.5 shadow-md flex-shrink-0 overflow-hidden">
                <img src="/agim.png" alt="Foto Siswa" className="w-full h-full object-cover rounded-full" />
              </div>
              <div>
                <h2 className="text-lg font-bold leading-snug drop-shadow-xs">
                  Imanda
                </h2>
                <span className="text-xs text-sky-100 font-medium block">
                  Pemain (Forward) • KU-17
                </span>
                <span className="inline-block mt-1.5 bg-white/20 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-yellow-200 border border-white/20">
                  📅 2026 Semester 1
                </span>
              </div>
            </div>

            {/* Overall Summary Badge */}
            <div className="bg-white/95 text-slate-800 px-3.5 py-2.5 rounded-2xl text-center shadow-md border border-white/40 flex flex-col items-center justify-center flex-shrink-0">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-0.5">
                Rata-Rata
              </span>
              <span className="text-xl font-bold text-emerald-600 leading-none">
                8.39
              </span>
              <span className="text-[10px] font-semibold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md mt-1 border border-sky-100">
                Predikat A
              </span>
            </div>
          </div>
        </div>

        {/* CATEGORY TAB SWITCHER */}
        <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center justify-between gap-1">
          <button
            onClick={() => setActiveTab("kepribadian")}
            className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer text-center ${
              activeTab === "kepribadian"
                ? "bg-white text-sky-600 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            🧠 Kepribadian
          </button>
          <button
            onClick={() => setActiveTab("fisik")}
            className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer text-center ${
              activeTab === "fisik"
                ? "bg-white text-sky-600 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            🏃 Fisik & Kognitif
          </button>
          <button
            onClick={() => setActiveTab("teknik")}
            className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer text-center ${
              activeTab === "teknik"
                ? "bg-white text-sky-600 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            ⚽ Teknik & Taktik
          </button>
        </div>

        {/* TABEL RAPORT BERGAYA KARTU ELEGAN */}
        <RaportCard 
          categoryTitle={
            activeTab === "kepribadian"
              ? "Aspek Kepribadian & Mental"
              : activeTab === "fisik"
                ? "Fisik, Psikologi & Kognitif"
                : "Teknik & Taktikal Lapangan"
          }
          stats={currentStats as ReportStats}
          data={currentData as ReportItem[]}
        />

        {/* CATATAN PELATIH KEPALA */}
        <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-4 flex items-start space-x-3 text-xs text-slate-800 shadow-2xs">
          <Sparkles className="w-5 h-5 text-sky-600 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block text-slate-900 mb-1">Catatan Evaluasi Pelatih Kepala:</span>
            <p className="leading-relaxed text-slate-600 font-normal">
              &ldquo;Imanda menunjukkan perkembangan yang sangat signifikan pada semester ini, terutama pada aspek etika, konsentrasi, dan akurasi shooting. Pertahankan motivasi dan terus mengasah ketahanan fisik!&rdquo;
            </p>
            <span className="block mt-2 font-semibold text-[11px] text-sky-700">
              — Coach Budi Santosa (Pelatih Kepala U-17)
            </span>
          </div>
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
