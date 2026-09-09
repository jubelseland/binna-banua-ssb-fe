import React from "react";
import { CalendarDays, CheckCircle2, Clock } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { StudentInjury } from "@/lib/api/injuries/injuries.schemas";
import {
  formatIdDate,
  getInjuryCategoryByValue,
  isStudentInjuryActive,
} from "@/lib/api/injuries/injuries.catalog";

interface CideraReportCardProps {
  data: StudentInjury;
  expanded?: boolean;
}

const KNOWN_STATUSES = ["pending", "reviewed", "recovering", "recovered"] as const;

function isKnownStatus(status: string): status is (typeof KNOWN_STATUSES)[number] {
  return KNOWN_STATUSES.includes(status as (typeof KNOWN_STATUSES)[number]);
}

function sentenceCase(value: string) {
  const normalized = value.replaceAll("_", " ").trim();
  return normalized ? normalized.charAt(0).toLocaleUpperCase("id-ID") + normalized.slice(1) : "";
}

export function CideraReportCard({ data, expanded = false }: CideraReportCardProps) {
  const { t } = useTranslation();
  const category = getInjuryCategoryByValue(data.category);
  const normalizedStatus = data.status?.toLocaleLowerCase("id-ID") ?? "";
  const isActive = isStudentInjuryActive(data.status);
  const statusLabel = isKnownStatus(normalizedStatus)
    ? t(`student_injury_status_${normalizedStatus}`)
    : sentenceCase(data.status ?? "");
  const submittedOn = data.created_at?.slice(0, 10);

  return (
    <article className="rounded-2xl border border-slate-100/90 bg-white p-4 shadow-2xs transition-shadow hover:shadow-sm sm:p-4.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex size-12 shrink-0 items-center justify-center rounded-full border text-xl ${category.color}`}
            aria-hidden="true"
          >
            {category.icon}
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {t("student_injury_type_label")}
            </span>
            <h4 className="truncate text-sm font-bold tracking-tight text-slate-900">
              {t(category.labelKey)}
            </h4>
          </div>
        </div>

        {statusLabel ? (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[9px] font-black uppercase tracking-wider ${
              isActive
                ? "border-amber-200/60 bg-amber-50 text-amber-800"
                : "border-emerald-200/60 bg-emerald-50 text-emerald-800"
            }`}
          >
            {isActive ? <Clock className="size-3" /> : <CheckCircle2 className="size-3" />}
            {statusLabel}
          </span>
        ) : null}
      </div>

      <p
        className={`mt-3 text-xs leading-relaxed text-slate-600 ${expanded ? "" : "line-clamp-3"}`}
      >
        {data.detail || t("student_injury_detail_empty")}
      </p>

      {submittedOn ? (
        <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] font-medium text-slate-400">
          <CalendarDays className="size-3.5" />
          <span>{formatIdDate(submittedOn)}</span>
        </div>
      ) : null}
    </article>
  );
}
