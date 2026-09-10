"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  ArrowLeft,
  CheckCircle2,
  CalendarDays,
  User,
  Filter,
  Stethoscope,
  Send,
  RefreshCw,
  Loader2,
  XCircle,
} from "lucide-react";
import {
  formatIdDate,
  getInjuryCategory,
  INJURY_SEVERITY_STYLES,
  INJURY_STATUS_STYLES,
} from "@/lib/api/injuries/injuries.catalog";
import type { InjuryReport, InjuryStatus } from "@/lib/api/injuries/injuries.schemas";
import {
  useCoachInjuries,
  useRecommendInjury,
  useUpdateInjuryStatus,
  useApproveInjury,
  useRejectInjury,
} from "@/lib/api/injuries/use-injuries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type CoachInjuryTab = "semua" | "pending" | "active" | "recovered";

function isActiveInjury(status: InjuryStatus) {
  return status === "reviewed" || status === "recovering";
}

function CoachInjuryCard({ report }: { report: InjuryReport }) {
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const approveInjury = useApproveInjury();
  const rejectInjury = useRejectInjury();
  const recommendInjury = useRecommendInjury();
  const updateStatus = useUpdateInjuryStatus();
  const category = getInjuryCategory(report.category_id);
  const [note, setNote] = useState(report.recommendation?.note ?? "");
  const [faskesName, setFaskesName] = useState(report.recommendation?.referrals?.[0]?.name ?? "");
  const [faskesPhone, setFaskesPhone] = useState(report.recommendation?.referrals?.[0]?.phone ?? "");

  const handleApprove = async () => {
    try {
      await approveInjury.mutateAsync({ id: report.id, note: note.trim() || undefined });
      toast.success("Laporan Cedera Disetujui", {
        description: report.student_name,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyetujui laporan cedera.");
    }
  };

  const handleReject = async () => {
    try {
      await rejectInjury.mutateAsync({
        id: report.id,
        reason: note.trim() || undefined,
      });
      toast.success("Laporan Cedera Ditolak", {
        description: report.student_name,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menolak laporan cedera.");
    }
  };

  const handleRecommend = async () => {
    if (!note.trim()) {
      toast.error(t("coach_injury_rec_required"), {
        description: t("coach_injury_rec_required_desc"),
      });
      return;
    }

    try {
      await recommendInjury.mutateAsync({
        id: report.id,
        payload: {
          note: note.trim(),
          coach_name: user?.name || "Coach Pembimbing",
          referrals: faskesName.trim()
            ? [
                {
                  id: `ref-${report.id}`,
                  name: faskesName.trim(),
                  type: "Fisioterapi",
                  phone: faskesPhone.trim() || undefined,
                  specialty: t(category.labelKey),
                },
              ]
            : [],
        },
      });
      toast.success(t("coach_injury_success"), {
        description: report.student_name,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan rekomendasi.");
    }
  };

  const handleStatus = async (status: InjuryStatus) => {
    try {
      await updateStatus.mutateAsync({ id: report.id, status });
      toast.success(t("coach_injury_status_updated"), {
        description: report.student_name,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui status.");
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm overflow-hidden relative">
      {report.status === "pending" && (
        <div className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl shadow-sm flex items-center">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse mr-1.5" />
          BARU
        </div>
      )}

      <div className="flex items-start space-x-3 mb-4 mt-1">
        <div className="w-12 h-12 rounded-full bg-slate-100 overflow-hidden border-2 border-white shadow-sm shrink-0">
          <img
            src={report.student_avatar || "/agim.png"}
            alt={report.student_name}
            className="w-full h-full object-cover"
            onError={(event) => {
              event.currentTarget.src = "/agim.png";
            }}
          />
        </div>
        <div className="min-w-0 flex-1 pr-10">
          <h3 className="font-bold text-sm text-slate-800">{report.student_name}</h3>
          <div className="flex items-center text-[11px] text-slate-500 font-medium mt-0.5 space-x-2">
            <span className="flex items-center">
              <User className="w-3 h-3 mr-1" /> {report.student_class}
            </span>
            <span>•</span>
            <span className="flex items-center">
              <CalendarDays className="w-3 h-3 mr-1" /> {formatIdDate(report.occurred_on)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 mb-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center space-x-2">
            <span className="text-lg">{category.icon}</span>
            <span className="text-xs font-bold text-slate-700">{t(category.labelKey)}</span>
          </div>
          <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border ${INJURY_SEVERITY_STYLES[report.severity]}`}>
            {t(`student_injury_sev_${report.severity}`)}
          </span>
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed bg-white p-2 rounded-lg border border-slate-100">
          {report.description}
        </p>
        <div className={`mt-2 w-full px-3 py-1.5 rounded-lg text-[11px] font-medium border ${INJURY_STATUS_STYLES[report.status]}`}>
          {t(`student_injury_status_${report.status}`)}
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={`rec-${report.id}`}>{t("coach_injury_rec_label")}</Label>
          <Textarea
            id={`rec-${report.id}`}
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t("coach_injury_rec_ph")}
            className="text-xs leading-relaxed"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <Label htmlFor={`faskes-${report.id}`}>{t("coach_injury_faskes_name")}</Label>
            <Input
              id={`faskes-${report.id}`}
              value={faskesName}
              onChange={(event) => setFaskesName(event.target.value)}
              placeholder={t("coach_injury_faskes_ph")}
              className="h-9 text-xs font-semibold"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`phone-${report.id}`}>{t("coach_injury_faskes_phone")}</Label>
            <Input
              id={`phone-${report.id}`}
              value={faskesPhone}
              onChange={(event) => setFaskesPhone(event.target.value)}
              placeholder="021-555-0101"
              className="h-9 text-xs font-semibold"
            />
          </div>
        </div>

        {report.status === "pending" && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              onClick={handleApprove}
              disabled={approveInjury.isPending || rejectInjury.isPending}
              className="w-full rounded-xl h-11 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center justify-center gap-1.5"
            >
              {approveInjury.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <CheckCircle2 className="size-4" />
              )}
              <span>Setujui</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReject}
              disabled={approveInjury.isPending || rejectInjury.isPending}
              className="w-full rounded-xl h-11 text-xs font-bold border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 shadow-sm flex items-center justify-center gap-1.5"
            >
              {rejectInjury.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <XCircle className="size-4" />
              )}
              <span>Tolak</span>
            </Button>
          </div>
        )}

        <Button
          type="button"
          onClick={handleRecommend}
          disabled={recommendInjury.isPending}
          className="w-full rounded-xl h-11 text-xs font-bold"
        >
          <Send className="size-4" />
          {t("coach_injury_send_rec")}
        </Button>

        {report.status !== "recovered" && report.status !== "rejected" && (
          <div className="flex items-center gap-2">
            {report.status !== "recovering" && (
              <Button
                type="button"
                variant="outline"
                onClick={() => handleStatus("recovering")}
                className="flex-1 rounded-xl h-11 text-xs font-bold bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 hover:text-amber-700"
              >
                <Stethoscope className="size-4" />
                {t("coach_injury_mark_recovering")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => handleStatus("recovered")}
              className="flex-1 rounded-xl h-11 text-xs font-bold bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-600"
            >
              <CheckCircle2 className="size-4" />
              {t("coach_injury_mark_recovered")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CoachInjuryPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { data: reports = [], isLoading, refetch, isRefetching } = useCoachInjuries();
  const [activeTab, setActiveTab] = useState<CoachInjuryTab>("semua");

  const pendingCount = reports.filter((item) => item.status === "pending").length;
  const activeCount = reports.filter((item) => isActiveInjury(item.status)).length;
  const recoveredCount = reports.filter((item) => item.status === "recovered").length;

  const filteredReports = useMemo(() => {
    if (activeTab === "pending") return reports.filter((item) => item.status === "pending");
    if (activeTab === "active") return reports.filter((item) => isActiveInjury(item.status));
    if (activeTab === "recovered") return reports.filter((item) => item.status === "recovered");
    return reports;
  }, [activeTab, reports]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      <div className="relative bg-[#0D47A1] px-5 pt-8 pb-16 overflow-hidden shadow-md">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center space-x-3.5">
            <button
              onClick={() => router.push("/pelatih/dashboard")}
              className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all shadow-sm cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">{t("coach_injury_title")}</h1>
              <p className="text-[11px] text-blue-200 font-medium">{t("coach_injury_desc")}</p>
            </div>
          </div>

          <button
            onClick={() => {
              refetch();
              toast.info("Memperbarui data laporan cedera...");
            }}
            disabled={isRefetching}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="px-5 -mt-10 relative z-20 mb-6">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="flex flex-col items-center flex-1 border-r border-slate-100">
            <span className="text-2xl font-black text-amber-500">{pendingCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_injury_stat_pending")}
            </span>
          </div>
          <div className="flex flex-col items-center flex-1 border-r border-slate-100">
            <span className="text-2xl font-black text-orange-500">{activeCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_injury_stat_active")}
            </span>
          </div>
          <div className="flex flex-col items-center flex-1">
            <span className="text-2xl font-black text-emerald-500">{recoveredCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_injury_stat_recovered")}
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 mb-4">
        <div className="bg-slate-200/60 p-1.5 rounded-2xl flex items-center justify-between">
          {(["semua", "pending", "active", "recovered"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-xl text-[11px] font-bold transition-all duration-200 cursor-pointer ${
                activeTab === tab
                  ? "bg-white text-blue-700 shadow-sm border border-slate-100"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t(
                tab === "semua"
                  ? "coach_injury_tab_all"
                  : tab === "pending"
                    ? "coach_injury_tab_pending"
                    : tab === "active"
                      ? "coach_injury_tab_active"
                      : "coach_injury_tab_recovered"
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 space-y-4 max-w-lg mx-auto w-full">
        {isLoading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-400 border border-slate-100">
            Memuat pengajuan cedera...
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
            <Filter className="w-10 h-10 text-slate-300 mb-3" />
            <h4 className="text-[13px] font-bold text-slate-600">{t("coach_injury_empty")}</h4>
            <p className="text-[11px] text-slate-400 mt-1">{t("coach_injury_empty_filter")}</p>
          </div>
        ) : (
          filteredReports.map((report) => <CoachInjuryCard key={report.id} report={report} />)
        )}
      </div>

      <MobileDock />
    </div>
  );
}
