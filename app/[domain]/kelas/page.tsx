"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
} from "lucide-react";
import { KelasCard, ClassGroup } from "@/components/cards/KelasCard";

export default function StudentClassesPage() {
  const router = useRouter();

  // Akordion aktif: secara default kita buka kelas anak Anda (ku-12) atau ku-7
  const [openClassId, setOpenClassId] = useState<string | null>("ku-12");

  // DATA DUMMY RINGKAS (TEPAT 3 KELAS AGAR FOKUS & BERSIH)
  const classesData: ClassGroup[] = [
    {
      id: "ku-7",
      title: "Kelas KU-7",
      ageRange: "Usia 6 - 7 Tahun (Foundation)",
      totalStudents: 22,
      schedule: "Senin & Rabu • 15:30 WIB",
      staffs: [
        { role: "Pelatih Kepala", name: "Bima Sakti", icon: "🛡️" },
        { role: "Asisten Pelatih", name: "Paul Labile Pogba", icon: "🤝" },
        { role: "Pelatih Kiper", name: "Kurnia Meiga", icon: "🧤" },
        { role: "Official Teknis", name: "Ian Holloway", icon: "📋" },
      ],
    },
    {
      id: "ku-10",
      title: "Kelas KU-10",
      ageRange: "Usia 8 - 10 Tahun (Skill & Technique)",
      totalStudents: 28,
      schedule: "Selasa & Jumat • 15:30 WIB",
      staffs: [
        { role: "Pelatih Kepala", name: "Indra Sjafri", icon: "🛡️" },
        { role: "Asisten Pelatih", name: "Nova Arianto", icon: "🤝" },
        { role: "Pelatih Kiper", name: "Markus Horison", icon: "🧤" },
        { role: "Official Teknis", name: "Rene Meulensteen", icon: "📋" },
      ],
    },
    {
      id: "ku-12",
      title: "Kelas KU-12 & KU-13",
      ageRange: "Usia 11 - 13 Tahun (Tactical & Squad)",
      totalStudents: 30,
      schedule: "Senin, Rabu & Jumat • 07:00 WIB",
      isUserClass: true, // Label khusus untuk kelas anak yang sedang aktif
      staffs: [
        { role: "Pelatih Kepala", name: "Coach Shin Tae-yong", icon: "🛡️" },
        { role: "Asisten Pelatih", name: "Choi Ju-young", icon: "🤝" },
        { role: "Pelatih Kiper", name: "Kim Bong-soo", icon: "🧤" },
        { role: "Official Teknis & Medis", name: "Sumardji & Tim Analitis", icon: "📋" },
      ],
    },
  ];

  const handleToggle = (id: string) => {
    setOpenClassId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* TOP STICKY HEADER - CLEAN & SIMPLE */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.push("/binna-banua/dashboard/siswa")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Daftar Kelas & Pembimbing
            </h1>
          </div>
        </div>
      </div>

      {/* WRAPPER KONTEN */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-4">
        
        {/* BANNER SINGKAT PENGENALAN AKADEMI */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-start space-x-3 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 font-bold text-lg border border-sky-100/60">
            ⚽
          </div>
          <div className="text-xs leading-relaxed text-slate-600">
            <span className="font-bold block text-sm text-slate-800">Kurikulum Kelompok Umur</span>
            <p className="mt-0.5 font-normal">
              Tekan pada masing-masing kelas di bawah ini untuk melihat jajaran pelatih dan staf official yang bertugas.
            </p>
          </div>
        </div>

        {/* DAFTAR AKORDION KELAS (CLEAN MODERN CARD) */}
        <div className="space-y-3 pt-1">
          {classesData.map((cls) => {
            const isOpen = openClassId === cls.id;

            return (
              <KelasCard
                key={cls.id}
                item={cls}
                isOpen={isOpen}
                onToggle={handleToggle}
              />
            );
          })}
        </div>

      </div>

      {/* BILAH NAVIGASI RESMI DI BAWAH */}
      <MobileDock />
    </div>
  );
}
