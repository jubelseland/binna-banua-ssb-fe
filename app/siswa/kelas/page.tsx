"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
} from "lucide-react";
import { KelasCard, ClassGroup } from "@/components/cards/KelasCard";
import { useTranslation } from "@/store/i18n-store";

export default function StudentClassesPage() {
  const router = useRouter();
  const { t } = useTranslation();

  // Akordion aktif: secara default kita buka kelas anak Anda (ku-12) atau ku-7
  const [openClassId, setOpenClassId] = useState<string | null>("a-2014");

  // DATA DUMMY RINGKAS (TEPAT 3 KELAS AGAR FOKUS & BERSIH)
  const classesData: ClassGroup[] = [
    {
      id: "a-2018",
      title: "Angkatan 2018",
      ageRange: "Fase Foundation (Usia 8)",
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
      id: "a-2016",
      title: "Angkatan 2016",
      ageRange: "Fase Skill & Technique (Usia 10)",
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
      id: "a-2014",
      title: "Angkatan 2014",
      ageRange: "Fase Tactical & Squad (Usia 12)",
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
            onClick={() => router.push("/siswa/dashboard")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {t("student_class_title")}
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
            <span className="font-bold block text-sm text-slate-800">{t("student_class_curriculum")}</span>
            <p className="mt-0.5 font-normal">
              {t("student_class_desc")}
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
