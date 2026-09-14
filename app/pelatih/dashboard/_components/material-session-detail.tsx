"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import type { TrainingMaterial } from "@/lib/api/materials/materials.schemas";
import type { DashboardRecord } from "../_utils/types";

type MaterialSessionDetailProps = {
  session: DashboardRecord;
  material: TrainingMaterial | null | undefined;
  isLoading: boolean;
  onBack: () => void;
};

const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const monthNames = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function MaterialSessionDetail({
  session,
  material,
  isLoading,
  onBack,
}: MaterialSessionDetailProps) {
  const { t } = useTranslation();
  const date = session.session_date ? new Date(session.session_date) : new Date();
  const dayName = dayNames[date.getDay()];
  const fullDate = `${date.getDate()} ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
  const sessionTime = session.start_time
    ? `${session.start_time.substring(0, 5)} - ${(session.end_time || "").substring(0, 5)} WITA`
    : "16:00 - 18:00 WITA";

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100 px-5 py-3.5 flex items-center justify-between shadow-2xs">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">{t("student_schedule_detail_title")}</h1>
            <p className="text-[11px] text-slate-500 font-medium">{session.notes || "Detail Kurikulum Sesi"}</p>
          </div>
        </div>
      </div>

      <MateriDetailView
        session={{
          id: session.id,
          materi: session.notes || "Materi Latihan Reguler",
          dayName,
          fullDate,
          time: sessionTime,
          location: session.location || "Lapangan Utama SSB Binna Banua",
          coach: session.coach?.name || "Belum ditentukan",
          ku: session.batch?.name || "KU-15 / KU-17",
        }}
        material={material}
        isLoading={isLoading}
      />
    </div>
  );
}
