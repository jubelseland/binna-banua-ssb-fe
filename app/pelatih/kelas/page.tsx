"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Users,
  ClipboardCheck,
  LineChart
} from "lucide-react";
import { toast } from "sonner";
import { KelasCard, ClassGroup } from "@/components/cards/KelasCard";
import { useTranslation } from "@/store/i18n-store";

export default function TeacherClassesPage() {
  const router = useRouter();
  const { t } = useTranslation();

  // Akordion aktif: secara default kita buka kelas pegangan coach ini (ku-12)
  const [openClassId, setOpenClassId] = useState<string | null>("ku-12");

  // DATA DUMMY RINGKAS (SAMA DENGAN SISWA UNTUK KONSISTENSI)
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
      isUserClass: true, // Label khusus untuk kelas pegangan coach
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

  const renderCoachActions = (clsId: string) => (
    <div className="grid grid-cols-2 gap-2 mt-3 animate-in fade-in">
      <button 
        onClick={() => router.push(`/pelatih/kelas/${clsId}/roster`)}
        className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center space-x-1.5 border border-slate-200"
      >
        <Users className="w-3.5 h-3.5" />
        <span>{t("coach_class_roster")}</span>
      </button>
      <button 
        onClick={() => router.push(`/pelatih/absensi?kelas=${clsId}`)}
        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 py-2.5 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center space-x-1.5 border border-emerald-200"
      >
        <ClipboardCheck className="w-3.5 h-3.5" />
        <span>{t("coach_class_attendance")}</span>
      </button>
      <button 
        onClick={() => toast.info(t("coach_class_formation_soon"))}
        className="bg-blue-50 hover:bg-blue-100 text-blue-700 py-2.5 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center space-x-1.5 border border-blue-200"
      >
        <LineChart className="w-3.5 h-3.5" />
        <span>{t("coach_class_formation")}</span>
      </button>
      <button 
        onClick={() => toast.info(t("coach_class_injury_soon"))}
        className="bg-rose-50 hover:bg-rose-100 text-rose-700 py-2.5 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center space-x-1.5 border border-rose-200"
      >
        <ClipboardCheck className="w-3.5 h-3.5" />
        <span>{t("coach_class_injury_report")}</span>
      </button>
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* TOP STICKY HEADER - CLEAN & SIMPLE */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.push("/pelatih/dashboard")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {t("coach_class_management")}
            </h1>
          </div>
        </div>
      </div>

      {/* WRAPPER KONTEN */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-4">
        
        {/* BANNER SINGKAT PENGENALAN AKADEMI (VERSI COACH) */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-start space-x-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-lg border border-blue-100">
            📊
          </div>
          <div className="text-xs leading-relaxed text-slate-600">
            <span className="font-bold block text-sm text-slate-800">{t("coach_class_active_list")}</span>
            <p className="mt-0.5 font-medium">
              {t("coach_class_desc")}
            </p>
          </div>
        </div>

        {/* DAFTAR AKORDION KELAS */}
        <div className="space-y-3 pt-2">
          {classesData.map((cls) => {
            const isOpen = openClassId === cls.id;
            // Hanya modifikasi isUserClass badge (sebelumnya "Kelas Anak Anda") menggunakan CSS dari KelasCard 
            // Kita biarkan saja logic isUserClass di KelasCard, 
            // Namun karena title badge text di KelasCard hardcoded "Kelas Anak Anda", 
            // Mari kita passing prop tambahan jika diperlukan, atau ganti text badge-nya secara generik.
            // Oh, since we modify KelasCard text... Wait.
            
            return (
              <KelasCard
                key={cls.id}
                item={{
                  ...cls, 
                  isUserClass: cls.isUserClass
                }}
                isOpen={isOpen}
                onToggle={handleToggle}
                renderActions={renderCoachActions(cls.id)}
                userClassLabel={t("coach_class_your_class")}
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
