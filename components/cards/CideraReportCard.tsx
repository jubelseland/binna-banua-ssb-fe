import React from "react";
import { Clock, CheckCircle2, Stethoscope, Ban, Activity } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { InjuryReport } from "@/lib/api/injuries/injuries.schemas";
import {
  formatIdDate,
  getInjuryCategory,
  INJURY_SEVERITY_STYLES,
  INJURY_STATUS_STYLES,
} from "@/lib/api/injuries/injuries.catalog";
import { HospitalCard, type HospitalRecord } from "@/components/cards/CideraCard";

interface CideraReportCardProps {
  data: InjuryReport;
  expanded?: boolean;
  onContact?: (hospital: HospitalRecord) => void;
}

export function CideraReportCard({ data, expanded = false, onContact }: CideraReportCardProps) {
  const { t } = useTranslation();
  const category = getInjuryCategory(data.category_id);
  const referrals = data.recommendation?.referrals ?? [];

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-4.5 shadow-2xs border border-slate-100/90 transition-all hover:shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl border ${category.color} shrink-0`}
          >
            {category.icon}
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {t("student_injury_type_label")}
            </span>
            <h4 className="text-sm font-bold text-slate-900 tracking-tight truncate">
              {t(category.labelKey)}
            </h4>
            <p className="text-[11px] text-slate-500 font-medium">
              {formatIdDate(data.occurred_on)}
            </p>
          </div>
        </div>
        <span
          className={`text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border shrink-0 ${INJURY_SEVERITY_STYLES[data.severity]}`}
        >
          {t(`student_injury_sev_${data.severity}`)}
        </span>
      </div>

      <p className={`text-xs text-slate-600 leading-relaxed ${expanded ? "" : "line-clamp-2"}`}>
        {data.description}
      </p>

      <div className="mt-3 flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg border ${
            data.can_train
              ? "bg-emerald-50 text-emerald-700 border-emerald-100"
              : "bg-rose-50 text-rose-700 border-rose-100"
          }`}
        >
          {data.can_train ? <Activity className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
          {data.can_train ? t("student_injury_can_train") : t("student_injury_cannot_train")}
        </span>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100">
        <div
          className={`w-full px-3 py-1.5 rounded-lg flex items-center space-x-2 font-medium text-[11px] border ${INJURY_STATUS_STYLES[data.status]}`}
        >
          {data.status === "recovered" ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Clock className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{t(`student_injury_status_${data.status}`)}</span>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 space-y-3">
          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
            <div className="flex items-center gap-2 mb-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {t("student_injury_rec_title")}
              </span>
            </div>
            {data.recommendation?.note ? (
              <p className="text-xs text-slate-700 leading-relaxed">{data.recommendation.note}</p>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">{t("student_injury_rec_empty")}</p>
            )}
          </div>

          {referrals.length > 0 && onContact && (
            <div className="space-y-3">
              {referrals.map((referral) => (
                <HospitalCard
                  key={referral.id}
                  hospital={{
                    id: referral.id,
                    name: referral.name,
                    type: referral.type,
                    distance: referral.distance || "",
                    address: referral.address || "",
                    phone: referral.phone || "-",
                    specialty: referral.specialty || t("student_injury_rec_title"),
                  }}
                  onContact={onContact}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
