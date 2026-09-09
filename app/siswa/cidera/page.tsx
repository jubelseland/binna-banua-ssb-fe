"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  HeartPulse,
  Activity,
  Info,
  Plus,
  AlertCircle,
  Send,
  History,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { CideraReportCard } from "@/components/cards/CideraReportCard";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { INJURY_CATEGORIES, todayIsoDate } from "@/lib/api/injuries/injuries.catalog";
import type { InjuryCategoryId, InjurySeverity } from "@/lib/api/injuries/injuries.schemas";
import { useCreateInjury, useStudentInjuries } from "@/lib/api/injuries/use-injuries";
import type { HospitalRecord } from "@/components/cards/CideraCard";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type InjuryView = "list" | "category" | "form";

export default function StudentInjuryPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const studentId = user?.id || "siswa-local";
  const { data: reports = [], isLoading } = useStudentInjuries(studentId);
  const createInjury = useCreateInjury();

  const [currentView, setCurrentView] = useState<InjuryView>("list");
  const [selectedInjury, setSelectedInjury] = useState<InjuryCategoryId | null>(null);
  const [occurredOn, setOccurredOn] = useState(todayIsoDate());
  const [severity, setSeverity] = useState<InjurySeverity>("sedang");
  const [description, setDescription] = useState("");

  const activeReports = reports.filter((item) => item.status !== "recovered");
  const activeInjury = INJURY_CATEGORIES.find((item) => item.id === selectedInjury);

  const resetForm = () => {
    setOccurredOn(todayIsoDate());
    setSeverity("sedang");
    setDescription("");
  };

  const handleBack = () => {
    if (currentView === "form") {
      setCurrentView("category");
      return;
    }
    if (currentView === "category") {
      setCurrentView("list");
      return;
    }
    router.push("/siswa/dashboard");
  };

  const handleSelectInjury = (id: InjuryCategoryId) => {
    setSelectedInjury(id);
    setCurrentView("form");
  };

  const handleContact = (hospital: HospitalRecord) => {
    toast.success(`Menghubungi ${hospital.name}`, {
      description: `Nomor: ${hospital.phone}`,
      duration: 3000,
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!selectedInjury) {
      setCurrentView("category");
      return;
    }

    if (!description.trim()) {
      toast.error(t("student_injury_toast_err_desc"), {
        description: t("student_injury_toast_err_desc_body"),
      });
      return;
    }

    try {
      await createInjury.mutateAsync({
        student_id: studentId,
        student_name: user?.name || "Siswa SSB",
        student_class: "KU-15",
        student_avatar: user?.avatar_url ?? "/agim.png",
        category_id: selectedInjury,
        occurred_on: occurredOn,
        severity,
        description: description.trim(),
        can_train: severity === "ringan",
      });

      toast.success(t("student_injury_toast_success"), {
        description: t("student_injury_toast_success_desc"),
        duration: 3500,
      });

      resetForm();
      setSelectedInjury(null);
      setCurrentView("list");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Pengajuan gagal dikirim.");
    }
  };

  const title =
    currentView === "form"
      ? t("student_injury_title_form")
      : currentView === "category"
        ? t("student_injury_title_category")
        : t("student_injury_title_list");

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-32 select-none font-sans">
      <div className="sticky top-0 z-30 bg-slate-50">
        <div className="bg-white px-5 pt-7 pb-4 shadow-2xs border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-3 min-w-0">
            <button
              onClick={handleBack}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-2xs cursor-pointer shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">{title}</h1>
          </div>
          {currentView === "list" && (
            <button
              type="button"
              onClick={() => router.push("/siswa/cidera/riwayat")}
              className="relative w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-2xs cursor-pointer shrink-0"
              aria-label={t("student_injury_history_open")}
            >
              <History className="w-4.5 h-4.5" />
              {reports.length > 0 && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-sky-500" />
              )}
            </button>
          )}
        </div>

        {currentView === "list" && (
          <div className="px-4 sm:px-5 pt-4 pb-3 max-w-xl mx-auto w-full">
            <button
              type="button"
              onClick={() => setCurrentView("category")}
              className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.99] transition-all duration-200 rounded-2xl p-4 sm:p-4.5 text-white shadow-md flex items-center justify-between cursor-pointer group border border-slate-800 text-left"
            >
              <div>
                <h2 className="text-sm font-bold text-white group-hover:text-sky-300 transition-colors">
                  {t("student_injury_apply_btn")}
                </h2>
                <p className="text-[11px] text-slate-300 mt-0.5 font-light">
                  {t("student_injury_apply_desc")}
                </p>
              </div>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 group-hover:bg-sky-600 flex items-center justify-center text-white transition-all duration-200 shadow-inner shrink-0 ml-2.5">
                <Plus className="w-5 h-5" />
              </div>
            </button>
          </div>
        )}
      </div>

      {currentView === "list" && (
        <div className="px-4 sm:px-5 pb-2 space-y-3 animate-in fade-in duration-200 max-w-xl mx-auto w-full">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-slate-800">
              {t("student_injury_active_title")}
            </h3>
            <span className="text-[11px] text-slate-400 font-medium">
              {activeReports.length} {t("student_injury_history_archive")}
            </span>
          </div>

          {isLoading ? (
            <div className="bg-white rounded-2xl p-7 text-center border border-slate-100 text-slate-400 shadow-2xs text-xs">
              Memuat pengajuan...
            </div>
          ) : activeReports.length === 0 ? (
            <div className="bg-white rounded-2xl p-7 text-center border border-slate-100 text-slate-400 shadow-2xs">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-medium">{t("student_injury_active_empty")}</p>
            </div>
          ) : (
            activeReports.map((item) => (
              <CideraReportCard
                key={item.id}
                data={item}
                expanded
                onContact={handleContact}
              />
            ))
          )}
        </div>
      )}

      {currentView === "category" && (
        <div className="px-4 sm:px-5 pt-5 animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-xl mx-auto w-full">
          <div className="bg-linear-to-br from-red-500 to-rose-600 rounded-2xl p-5 text-white mb-6 shadow-lg shadow-red-500/20 relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <HeartPulse className="w-5 h-5 text-white/90" />
                <span className="font-bold text-sm tracking-wide">{t("student_injury_hero_kicker")}</span>
              </div>
              <p className="text-xs text-red-50/90 leading-relaxed max-w-65">
                {t("student_injury_hero_body")}
              </p>
            </div>
            <Activity className="absolute -bottom-4 -right-4 w-32 h-32 text-white/10" />
          </div>

          <h3 className="font-bold text-slate-800 mb-3 px-1">{t("student_injury_section_location")}</h3>
          <div className="grid grid-cols-2 gap-3">
            {INJURY_CATEGORIES.map((injury) => {
              const isActive = selectedInjury === injury.id;
              return (
                <button
                  key={injury.id}
                  type="button"
                  onClick={() => handleSelectInjury(injury.id)}
                  className={`bg-white p-4 rounded-2xl flex flex-col items-center justify-center gap-3 shadow-sm hover:shadow-md transition-all active:scale-95 group cursor-pointer border ${
                    isActive ? "border-red-300 bg-red-50/40" : "border-slate-100 hover:border-red-200"
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl border ${injury.color} group-hover:scale-110 transition-transform`}
                  >
                    {injury.icon}
                  </div>
                  <span className="font-bold text-xs text-slate-700 text-center">
                    {t(injury.labelKey)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {currentView === "form" && activeInjury && (
        <div className="px-4 sm:px-5 pt-4 space-y-5 animate-in slide-in-from-right duration-200 max-w-xl mx-auto w-full">
          <div className="bg-sky-50 border border-sky-100 rounded-2xl p-4 text-sky-950 flex space-x-3 shadow-2xs">
            <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs leading-relaxed">
              <h4 className="font-bold text-sky-900 text-xs">{t("student_injury_form_info_title")}</h4>
              <p className="text-slate-600 text-[11px]">{t("student_injury_form_info_desc")}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center text-xl border ${activeInjury.color}`}
            >
              {activeInjury.icon}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {t("student_injury_type_label")}
              </span>
              <h3 className="font-bold text-slate-800">{t(activeInjury.labelKey)}</h3>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCurrentView("category")}
              className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100"
            >
              {t("student_injury_change")}
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="injury-date">{t("student_injury_form_date")}</Label>
              <DatePicker value={occurredOn} onChange={setOccurredOn} />
            </div>

            <div className="space-y-1.5">
              <Label>{t("student_injury_form_severity")}</Label>
              <ToggleGroup
                type="single"
                variant="outline"
                size="lg"
                value={severity}
                onValueChange={(value) => {
                  if (value) setSeverity(value as InjurySeverity);
                }}
                className="grid grid-cols-3 gap-2"
              >
                {(["ringan", "sedang", "berat"] as const).map((level) => (
                  <ToggleGroupItem key={level} value={level} className="text-xs font-bold">
                    {t(`student_injury_sev_${level}`)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="injury-desc">{t("student_injury_form_desc")}</Label>
              <Textarea
                id="injury-desc"
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={t("student_injury_form_desc_ph")}
                required
                className="text-xs leading-relaxed min-h-24"
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={createInjury.isPending}
                className="w-full rounded-xl h-11 text-xs font-bold"
              >
                <Send className="size-3.5" />
                {t("student_injury_form_submit")}
              </Button>
            </div>
          </form>
        </div>
      )}

      <MobileDock />
    </div>
  );
}
