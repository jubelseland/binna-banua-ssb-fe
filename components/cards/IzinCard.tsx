import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileImage,
  FileText,
  HeartPulse,
  XCircle,
} from "lucide-react";
import {
  formatLeaveRange,
  getLeaveAttachmentUrl,
  getLeaveApprover,
  getLeaveDuration,
  getLeaveKind,
  getLeaveStatus,
} from "@/lib/api/leaves/leaves.catalog";
import type { StudentLeave } from "@/lib/api/leaves/leaves.schemas";
import { useTranslation } from "@/store/i18n-store";

interface IzinCardProps {
  data: StudentLeave;
  onPreviewImage: (leaveId: string) => void;
}

export function IzinCard({ data, onPreviewImage }: IzinCardProps) {
  const { t, lang } = useTranslation();
  const kind = getLeaveKind(data);
  const status = getLeaveStatus(data);
  const approver = getLeaveApprover(data);
  const duration = getLeaveDuration(data);
  const hasAttachment = Boolean(getLeaveAttachmentUrl(data));

  const isPending = status === "pending";
  const isApproved = status === "approved";
  const isRejected = status === "rejected";

  return (
    <article className="overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs transition-all duration-200 hover:shadow-md hover:border-slate-300/90 flex flex-col gap-3">
      {/* 1. Header: Kategori Izin/Sakit + Status Badge */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
              kind === "SAKIT"
                ? "border-rose-200/70 bg-rose-50 text-rose-700"
                : "border-amber-200/70 bg-amber-50 text-amber-700"
            }`}
          >
            {kind === "SAKIT" ? (
              <HeartPulse className="w-3 h-3 text-rose-500" />
            ) : (
              <FileText className="w-3 h-3 text-amber-500" />
            )}
            {kind === "SAKIT" ? t("leave_type_sick") : t("leave_type_permit")}
          </span>
        </div>

        {/* Status Badge */}
        <span
          className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border shadow-2xs ${
            isPending
              ? "bg-amber-50 text-amber-700 border-amber-200/80"
              : isApproved
              ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
              : "bg-rose-50 text-rose-700 border-rose-200/80"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full mr-1.5 shrink-0 ${
              isPending
                ? "bg-amber-500 animate-pulse"
                : isApproved
                ? "bg-emerald-500"
                : "bg-rose-500"
            }`}
          />
          {isApproved
            ? t("leave_status_approved")
            : isRejected
            ? t("student_leave_status_rejected")
            : t("leave_card_status_pending")}
        </span>
      </div>

      {/* 2. Full-width Rentang Tanggal & Durasi */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-800 truncate">
            {formatLeaveRange(data, lang)}
          </span>
        </div>
        <span className="shrink-0 text-[10px] sm:text-[11px] font-black text-slate-700 bg-white border border-slate-200/80 px-2 py-0.5 rounded-lg shadow-2xs whitespace-nowrap">
          {duration} {t("leave_days")}
        </span>
      </div>

      {/* 3. Keterangan Alasan & Dokumen */}
      <div className="rounded-xl bg-slate-50/70 border border-slate-100/90 p-3 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <FileText className="w-3 h-3 text-slate-400" />
            Keterangan
          </span>
          {hasAttachment && (
            <button
              type="button"
              onClick={() => onPreviewImage(data.id)}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-white hover:bg-sky-50 border border-sky-100 px-2.5 py-0.5 rounded-lg transition-colors shadow-2xs active:scale-95"
            >
              <FileImage className="w-3 h-3 text-sky-500" />
              <span>{t("leave_card_view_doc")}</span>
            </button>
          )}
        </div>
        <p className="text-xs text-slate-700 font-medium leading-relaxed line-clamp-2">
          {data.reason || t("student_leave_reason_unavailable")}
        </p>
      </div>

      {/* 4. Footer Note (Approver / Status Note) */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
        {isApproved ? (
          <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              {t("leave_status_approved")}
              {approver ? <strong className="font-bold"> ({approver})</strong> : null}
            </span>
          </span>
        ) : isRejected ? (
          <span className="text-[11px] font-medium text-rose-700 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span>{t("student_leave_status_rejected")}</span>
          </span>
        ) : (
          <span className="text-[11px] font-medium text-amber-700 flex items-center gap-1.5">
            <Clock3 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>{t("leave_card_status_pending")}</span>
          </span>
        )}
      </div>
    </article>
  );
}
