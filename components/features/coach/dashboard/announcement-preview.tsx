"use client";

import { Megaphone } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

export function AnnouncementPreview({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();

  return (
    <section>
      <h2 className="text-sm font-bold text-slate-800 mb-3 px-1">{t("coach_dash_announcement")}</h2>
      <button
        type="button"
        onClick={onOpen}
        className="w-full text-left bg-white rounded-[24px] p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex items-start space-x-3.5 mb-6 cursor-pointer hover:border-blue-200 hover:shadow-md transition-all group"
      >
        <div className="w-10 h-10 rounded-[14px] bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
          <Megaphone className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-[12px] font-bold text-slate-800">{t("coach_dash_briefing_title")}</h3>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed pr-2">{t("coach_dash_briefing_desc")}</p>
          <p className="text-[9px] font-bold text-slate-400 mt-2.5 tracking-wide">29 APRIL 2026</p>
        </div>
      </button>
    </section>
  );
}
