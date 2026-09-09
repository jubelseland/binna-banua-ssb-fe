"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { CideraReportCard } from "@/components/cards/CideraReportCard";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useStudentInjuries } from "@/lib/api/injuries/use-injuries";
import { toast } from "sonner";
import type { HospitalRecord } from "@/components/cards/CideraCard";

export default function StudentInjuryHistoryPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const studentId = user?.id || "siswa-local";
  const { data: reports = [], isLoading } = useStudentInjuries(studentId);

  const handleContact = (hospital: HospitalRecord) => {
    toast.success(`Menghubungi ${hospital.name}`, {
      description: `Nomor: ${hospital.phone}`,
      duration: 3000,
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-32 select-none font-sans">
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-2xs border-b border-slate-100 flex items-center space-x-3">
        <button
          onClick={() => router.push("/siswa/cidera")}
          className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-2xs cursor-pointer shrink-0"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
            {t("student_injury_history_title")}
          </h1>
          <p className="text-[11px] text-slate-400 font-medium">
            {t("student_injury_history_total")}: {reports.length} {t("student_injury_history_archive")}
          </p>
        </div>
      </div>

      <div className="px-4 sm:px-5 pt-5 space-y-3 animate-in fade-in duration-200 max-w-xl mx-auto w-full">
        {isLoading ? (
          <div className="bg-white rounded-2xl p-7 text-center border border-slate-100 text-slate-400 shadow-2xs text-xs">
            Memuat pengajuan...
          </div>
        ) : reports.length === 0 ? (
          <div className="bg-white rounded-2xl p-7 text-center border border-slate-100 text-slate-400 shadow-2xs">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-xs font-medium">{t("student_injury_history_empty")}</p>
          </div>
        ) : (
          reports.map((item) => (
            <CideraReportCard
              key={item.id}
              data={item}
              expanded
              onContact={handleContact}
            />
          ))
        )}
      </div>

      <MobileDock />
    </div>
  );
}
