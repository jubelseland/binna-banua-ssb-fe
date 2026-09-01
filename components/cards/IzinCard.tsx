import React from "react";
import { Clock, CheckCircle2, Image as ImageIcon } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

export interface IzinRecord {
  id: string;
  type: string;
  duration: number;
  dateStr: string;
  reason: string;
  attachmentName?: string;
  imageUrl?: string;
  status: "pending" | "approved" | "rejected";
  approver?: string;
}

interface IzinCardProps {
  data: IzinRecord;
  onPreviewImage: (title: string, image: string) => void;
}

export function IzinCard({ data, onPreviewImage }: IzinCardProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-4.5 shadow-2xs border border-slate-100/90 transition-all hover:shadow-sm">
      {/* Top Tag & Duration */}
      <div className="flex items-center justify-between text-xs mb-1.5">
        <div className="flex items-center space-x-2">
          <span
            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
              data.type === "SAKIT"
                ? "bg-sky-50 text-sky-700 border border-sky-100"
                : "bg-amber-50 text-amber-800 border border-amber-100"
            }`}
          >
            {data.type === "SAKIT" ? t("leave_type_sick") : t("leave_type_permit")}
          </span>
          <span className="text-slate-300 font-bold">•</span>
          <span className="text-[11px] text-slate-600 font-semibold">
            {data.duration} {t("leave_days")}
          </span>
        </div>
        <div className="text-slate-400">
          <Clock className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Date Range - Font UKURAN PAS */}
      <h4 className="text-sm font-bold text-slate-900 tracking-tight">
        {data.dateStr}
      </h4>

      {/* Alasan */}
      <p className="text-xs text-slate-600 mt-1 font-normal line-clamp-2 leading-relaxed">
        {data.reason}
      </p>

      {/* Tautan Lihat Bukti / Foto Asli */}
      <div className="mt-3">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPreviewImage(
              data.attachmentName || "Foto Surat Bukti",
              data.imageUrl || (data.type === "SAKIT" ? "/surat_dokter.png" : "/surat_izin.png")
            );
          }}
          className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-sky-600 hover:text-sky-700 active:scale-95 transition-transform bg-sky-50/80 hover:bg-sky-100 px-2.5 py-1.5 rounded-lg border border-sky-100 cursor-pointer"
        >
          <ImageIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <span>{t("leave_card_view_doc")}</span>
        </button>
      </div>

      {/* Bottom Status Ribbon - RINGKAS */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center text-[11px]">
        {data.status === "pending" && (
          <div className="w-full bg-amber-50 text-amber-900 border border-amber-200/60 px-3 py-1.5 rounded-lg flex items-center space-x-2 font-medium">
            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 animate-pulse" />
            <span>
              {t("leave_card_status_pending")} <strong className="font-bold">Coach Budi</strong>
            </span>
          </div>
        )}
        {data.status === "approved" && (
          <div className="w-full bg-emerald-50 text-emerald-900 border border-emerald-200/60 px-3 py-1.5 rounded-lg flex items-center space-x-2 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              {t("leave_status_approved")} <strong className="font-bold">{data.approver}</strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
