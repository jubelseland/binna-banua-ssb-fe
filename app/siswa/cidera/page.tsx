"use client";

import { useMemo, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, History, Info, Plus, Send } from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { CideraReportCard } from "@/components/cards/CideraReportCard";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTranslation } from "@/store/i18n-store";
import { useInjuryFormStore } from "@/store/injury-form-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  INJURY_CATEGORIES,
  isStudentInjuryActive,
  sortStudentInjuriesDesc,
} from "@/lib/api/injuries/injuries.catalog";
import {
  injuryCategoryValueSchema,
  injuryFormSchema,
} from "@/lib/api/injuries/injuries.schemas";
import type { InjurySeverity } from "@/lib/api/injuries/injuries.schemas";
import { useCreateInjury, useStudentInjuries } from "@/lib/api/injuries/use-injuries";

export default function StudentInjuryPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const {
    view,
    category,
    occurredOn,
    severity,
    detail,
    errors,
    openForm,
    closeForm,
    setCategory,
    setOccurredOn,
    setSeverity,
    setDetail,
    setErrors,
    resetForm,
  } = useInjuryFormStore();
  const {
    data: reports = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useStudentInjuries(user?.id);
  const createInjury = useCreateInjury();

  const sortedReports = useMemo(() => sortStudentInjuriesDesc(reports), [reports]);
  const activeReports = useMemo(
    () => sortedReports.filter((item) => isStudentInjuryActive(item.status_code ?? item.status)),
    [sortedReports],
  );

  const handleBack = () => {
    if (view === "form") {
      closeForm();
      return;
    }
    router.push("/siswa/dashboard");
  };

  const handleOpenForm = () => {
    resetForm();
    openForm();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = injuryFormSchema.safeParse({
      category,
      occurred_on: occurredOn,
      severity,
      detail,
    });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const nextErrors = {
        category: fieldErrors.category?.[0],
        detail: fieldErrors.detail?.[0],
      };
      setErrors(nextErrors);
      toast.error(t("student_injury_form_incomplete"), {
        description: nextErrors.category || nextErrors.detail,
      });
      return;
    }

    try {
      await createInjury.mutateAsync({
        category: parsed.data.category,
        detail: parsed.data.detail,
      });
      toast.success(t("student_injury_toast_success"), {
        description: t("student_injury_toast_success_desc"),
        duration: 3500,
      });
      closeForm();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("student_injury_submit_error"));
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-28 font-sans text-slate-800 select-none">
      <div className="sticky top-0 z-30 bg-slate-50">
        <div className="flex items-center justify-between border-b border-slate-100 bg-white px-5 pt-7 pb-4 shadow-2xs">
          <div className="flex min-w-0 items-center space-x-3">
            <button
              type="button"
              onClick={handleBack}
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-2xs transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
              aria-label="Kembali"
            >
              <ArrowLeft className="size-4.5" />
            </button>
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {view === "form"
                ? t("student_injury_title_form")
                : t("student_injury_title_list")}
            </h1>
          </div>

          {view === "list" ? (
            <button
              type="button"
              onClick={() => router.push("/siswa/cidera/riwayat")}
              className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-2xs transition-all hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-95"
              aria-label={t("student_injury_history_open")}
            >
              <History className="size-4.5" />
              {reports.length > 0 ? (
                <span className="absolute top-1 right-1 size-1.5 rounded-full bg-sky-500" />
              ) : null}
            </button>
          ) : null}
        </div>

        {view === "list" ? (
          <div className="mx-auto w-full max-w-xl px-4 pt-4 pb-3 sm:px-5">
            <button
              type="button"
              onClick={handleOpenForm}
              className="group flex w-full cursor-pointer items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4 text-left text-white shadow-md transition-all duration-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-[0.99] sm:p-4.5"
            >
              <div>
                <h2 className="text-sm font-bold text-white transition-colors group-hover:text-sky-300">
                  {t("student_injury_apply_btn")}
                </h2>
                <p className="mt-0.5 text-[11px] font-light text-slate-300">
                  {t("student_injury_apply_desc")}
                </p>
              </div>
              <div className="ml-2.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-white shadow-inner transition-all duration-200 group-hover:bg-sky-600 sm:size-10">
                <Plus className="size-5" />
              </div>
            </button>
          </div>
        ) : null}
      </div>

      {view === "list" ? (
        <main className="mx-auto w-full max-w-xl space-y-3 px-4 pb-2 sm:px-5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-slate-800">
              {t("student_injury_active_title")}
            </h2>
            <span className="text-[11px] font-medium text-slate-400">
              {activeReports.length} {t("student_injury_history_archive")}
            </span>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-slate-100 bg-white p-7 text-center text-xs text-slate-400 shadow-2xs">
              {t("student_injury_loading")}
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-rose-100 bg-white p-7 text-center text-slate-500 shadow-2xs">
              <AlertCircle className="mx-auto mb-2 size-8 text-rose-300" />
              <p className="text-xs font-medium">{t("student_injury_load_error")}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isFetching}
                onClick={() => refetch()}
                className="mt-3 rounded-xl text-xs"
              >
                {t("student_injury_retry")}
              </Button>
            </div>
          ) : activeReports.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white p-7 text-center text-slate-400 shadow-2xs">
              <AlertCircle className="mx-auto mb-2 size-8 text-slate-300" />
              <p className="text-xs font-medium">{t("student_injury_active_empty")}</p>
            </div>
          ) : (
            activeReports.map((item) => (
              <CideraReportCard
                key={item.id}
                data={item}
                expanded
                onOpen={(id) => router.push(`/siswa/cidera/${encodeURIComponent(id)}`)}
              />
            ))
          )}
        </main>
      ) : (
        <main className="mx-auto w-full max-w-xl space-y-5 px-4 pt-4 sm:px-5">
          <div className="flex space-x-3 rounded-2xl border border-sky-100 bg-sky-50 p-4 text-sky-950 shadow-2xs">
            <Info className="mt-0.5 size-5 shrink-0 text-sky-600" />
            <div className="space-y-0.5 text-xs leading-relaxed">
              <h2 className="text-xs font-bold text-sky-900">
                {t("student_injury_form_info_title")}
              </h2>
              <p className="text-[11px] text-slate-600">
                {t("student_injury_form_info_desc")}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="injury-category">{t("student_injury_form_category")}</Label>
              <Select
                value={category}
                onValueChange={(value) => {
                  const parsedCategory = injuryCategoryValueSchema.safeParse(value);
                  if (parsedCategory.success) setCategory(parsedCategory.data);
                }}
              >
                <SelectTrigger
                  id="injury-category"
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={errors.category ? "injury-category-error" : undefined}
                  className={`h-14 w-full rounded-2xl bg-white px-4 text-sm font-semibold ${
                    errors.category ? "border-rose-400 ring-3 ring-rose-100" : "border-slate-200"
                  }`}
                >
                  <SelectValue placeholder={t("student_injury_form_category_ph")} />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  {INJURY_CATEGORIES.map((injury) => (
                    <SelectItem key={injury.id} value={injury.apiValue}>
                      {`${injury.icon} ${t(injury.labelKey)}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category ? (
                <p id="injury-category-error" className="px-1 text-[11px] font-medium text-rose-600">
                  {t("student_injury_form_category_required")}
                </p>
              ) : null}
            </div>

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
              <Label htmlFor="injury-detail">{t("student_injury_form_desc")}</Label>
              <Textarea
                id="injury-detail"
                rows={5}
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                placeholder={t("student_injury_form_desc_ph")}
                aria-invalid={Boolean(errors.detail)}
                aria-describedby={errors.detail ? "injury-detail-error" : undefined}
                className={`min-h-32 bg-white text-xs leading-relaxed ${
                  errors.detail ? "border-rose-400 ring-3 ring-rose-100" : ""
                }`}
              />
              {errors.detail ? (
                <p id="injury-detail-error" className="px-1 text-[11px] font-medium text-rose-600">
                  {errors.detail}
                </p>
              ) : null}
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={createInjury.isPending}
                className="h-11 w-full rounded-xl text-xs font-bold"
              >
                <Send className="size-3.5" />
                {createInjury.isPending
                  ? t("student_injury_form_submitting")
                  : t("student_injury_form_submit")}
              </Button>
            </div>
          </form>
        </main>
      )}

      <MobileDock />
    </div>
  );
}
