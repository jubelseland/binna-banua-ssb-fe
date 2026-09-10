import { CheckCircle2, Clock3, FileImage, XCircle } from "lucide-react";
import {
  formatLeaveRange,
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

  return (
    <article className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.05)] transition-shadow hover:shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-1 text-[10px] font-black tracking-[0.12em] ${
                kind === "SAKIT"
                  ? "border-rose-100 bg-rose-50 text-rose-700"
                  : "border-amber-200/70 bg-amber-50 text-amber-800"
              }`}
            >
              {kind === "SAKIT" ? t("leave_type_sick") : t("leave_type_permit")}
            </span>
            <span className="size-1 rounded-full bg-slate-300" aria-hidden="true" />
            <span className="text-[11px] font-bold text-slate-500">
              {duration} {t("leave_days")}
            </span>
          </div>
          <Clock3 className="mt-1 size-4 shrink-0 text-slate-400" aria-hidden="true" />
        </div>

        <h3 className="mt-3 text-[15px] font-black tracking-tight text-slate-900">
          {formatLeaveRange(data, lang)}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {data.reason || t("student_leave_reason_unavailable")}
        </p>

        <button
          type="button"
          onClick={() => onPreviewImage(data.id)}
          className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 text-[11px] font-bold text-sky-700 transition-colors hover:border-sky-200 hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30"
        >
          <FileImage className="size-4" aria-hidden="true" />
          {t("leave_card_view_doc")}
        </button>
      </div>

      <div className="border-t border-slate-100 px-4 py-3 sm:px-5">
        {status === "approved" ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-900">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              {t("leave_status_approved")}
              {approver ? <strong className="font-bold"> {approver}</strong> : null}
            </span>
          </div>
        ) : status === "rejected" ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200/70 bg-rose-50 px-3 py-2.5 text-[11px] leading-relaxed text-rose-900">
            <XCircle className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{t("student_leave_status_rejected")}</span>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/70 bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-900">
            <Clock3 className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>{t("leave_card_status_pending")}</span>
          </div>
        )}
      </div>
    </article>
  );
}
