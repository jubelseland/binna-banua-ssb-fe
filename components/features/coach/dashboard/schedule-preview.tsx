"use client";

import { BookOpen, Calendar, ChevronRight, MapPin, Users } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { DashboardSchedule } from "./types";

type SchedulePreviewProps = {
  schedules: DashboardSchedule[];
  isLoading: boolean;
  title: string;
  onOpenSchedule: () => void;
  onOpenMaterials: () => void;
  onOpenMaterial: (schedule: DashboardSchedule) => void;
};

const themes = [
  { wrapper: "bg-blue-50", dot: "bg-blue-500", text: "text-blue-700", border: "border-blue-100" },
  { wrapper: "bg-orange-50", dot: "bg-orange-500", text: "text-orange-700", border: "border-orange-100" },
  { wrapper: "bg-emerald-50", dot: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-100" },
];

function timePart(value: unknown) {
  return typeof value === "string" ? value.substring(0, 5) : "-";
}

export function SchedulePreview({
  schedules,
  isLoading,
  title,
  onOpenSchedule,
  onOpenMaterials,
  onOpenMaterial,
}: SchedulePreviewProps) {
  const { t } = useTranslation();

  return (
    <section>
      <div className="flex items-center justify-between px-1 mb-3">
        <h2 className="text-sm font-bold text-slate-800">{title}</h2>
        <button
          type="button"
          onClick={onOpenSchedule}
          className="text-[11px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
        >
          {t("coach_dash_edit_schedule")}
        </button>
      </div>
      <div className="relative pl-5">
        <div className="absolute left-[7px] top-2 bottom-4 w-0.5 bg-slate-200" />

        {isLoading ? (
          <div className="text-center py-4 text-xs font-medium text-slate-500 animate-pulse">Memuat jadwal...</div>
        ) : schedules.length === 0 ? (
          <EmptySchedule onOpenMaterials={onOpenMaterials} />
        ) : (
          schedules.map((schedule, index) => {
            const theme = themes[index % themes.length];
            return (
              <div key={schedule.id} className="relative bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
                <div className={`absolute top-4 -left-[19px] w-4 h-4 ${theme.wrapper} rounded-full border-[3px] border-white flex items-center justify-center shadow-sm`}>
                  <div className={`w-1.5 h-1.5 ${theme.dot} rounded-full`} />
                </div>
                <div className="flex justify-between items-start">
                  <div>
                    <span className={`inline-flex items-center justify-center ${theme.wrapper} ${theme.text} text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider mb-1.5 border ${theme.border}`}>
                      {schedule.batch?.name || "UMUM"}
                    </span>
                    <h3 className="text-[13px] font-bold text-slate-800 leading-tight">
                      {schedule.notes || t("coach_dash_routine")}
                    </h3>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg text-center min-w-[50px]">
                    <span className="block text-[11px] font-extrabold text-slate-700">{timePart(schedule.start_time)}</span>
                    <span className="block text-[9px] font-medium text-slate-400">{timePart(schedule.end_time)}</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center space-x-3 text-[10px] font-medium text-slate-500">
                  <div className="flex items-center">
                    <MapPin className="w-3 h-3 mr-1 text-slate-400" /> {schedule.location || t("coach_dash_tbd")}
                  </div>
                  <div className="flex items-center">
                    <Users className="w-3 h-3 mr-1 text-slate-400" /> 18 {t("coach_dash_players")}
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onOpenMaterial(schedule)}
                    className="w-full text-left flex items-center text-slate-700 font-semibold hover:text-blue-700 bg-blue-50/50 hover:bg-blue-50 border border-blue-100/80 rounded-xl p-2.5 transition-colors cursor-pointer group text-xs"
                  >
                    <BookOpen className="w-4 h-4 text-blue-500 mr-2 flex-shrink-0" />
                    <span className="flex-1 min-w-0">
                      Materi:{" "}
                      <strong className="text-blue-700 underline decoration-blue-300 underline-offset-2">
                        {schedule.notes || "Materi Latihan Reguler"}
                      </strong>
                    </span>
                    <span className="text-[11px] font-bold text-blue-600 mr-1 flex items-center gap-0.5">
                      Lihat detail
                      <ChevronRight className="w-3.5 h-3.5 text-blue-500" />
                    </span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

function EmptySchedule({ onOpenMaterials }: { onOpenMaterials: () => void }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center border border-dashed border-slate-300 rounded-2xl bg-slate-50/50 mt-2 mb-4">
      <div className="w-12 h-12 bg-white shadow-sm text-slate-400 rounded-full flex items-center justify-center mb-3 border border-slate-100">
        <Calendar className="w-5 h-5 text-slate-400" />
      </div>
      <span className="text-[13px] font-bold text-slate-700">{t("coach_dash_free_time")}</span>
      <span className="text-[11px] font-medium text-slate-500 mt-1 max-w-[220px]">
        {t("coach_dash_free_time_desc")}
      </span>
      <button
        type="button"
        onClick={onOpenMaterials}
        className="mt-3.5 inline-flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-xs"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>Lihat Kurikulum Materi</span>
      </button>
    </div>
  );
}
