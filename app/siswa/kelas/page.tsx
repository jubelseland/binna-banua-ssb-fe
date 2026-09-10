"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Users,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { getSquadStudentPhoto } from "@/lib/api/squads/squads.catalog";
import { useSquadStudents } from "@/lib/api/squads/use-squads";
import {
  getAgeClassKit,
  getTeamStaff,
  getTeamStaffById,
} from "@/lib/api/teams/teams.catalog";
import { useStudentTeam } from "@/lib/api/teams/use-teams";
import { useClassUiStore } from "@/store/class-ui-store";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { StaffCard } from "./_components/staff-card";
import { StaffDetailSheet } from "./_components/staff-detail-sheet";

const TEAMMATE_PREVIEW = 4;

function ClassPageSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="h-44 animate-pulse rounded-[28px] bg-slate-200/80" />
      <div className="space-y-3">
        <div className="h-4 w-32 animate-pulse rounded-full bg-slate-200" />
        <div className="h-20 animate-pulse rounded-[22px] bg-white" />
        <div className="h-20 animate-pulse rounded-[22px] bg-white" />
      </div>
    </div>
  );
}

export default function StudentClassPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const userId = usePwaUserStore((state) => state.user?.id);
  const {
    data: team,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useStudentTeam({ id: userId });
  const { data: classmates = [], isLoading: isRosterLoading } = useSquadStudents(
    Boolean(team),
  );

  const selectedStaffId = useClassUiStore((state) => state.selectedStaffId);
  const openStaffDetail = useClassUiStore((state) => state.openStaffDetail);
  const closeStaffDetail = useClassUiStore((state) => state.closeStaffDetail);

  useEffect(() => () => closeStaffDetail(), [closeStaffDetail]);

  const staff = useMemo(() => (team ? getTeamStaff(team) : []), [team]);
  const selectedStaff = team ? getTeamStaffById(team, selectedStaffId) : null;
  const kit = getAgeClassKit(team?.age_class);
  const teammatePreview = classmates.slice(0, TEAMMATE_PREVIEW);

  const handleBack = useCallback(() => {
    router.push("/siswa/dashboard");
  }, [router]);

  const handleOpenSquad = useCallback(() => {
    router.push("/siswa/tim");
  }, [router]);

  return (
    <div className="flex min-h-dvh select-none flex-col bg-[#EEF2F7] pb-28 font-sans text-slate-800">
      <header className="sticky top-0 z-30 flex items-center border-b border-slate-200/70 bg-[#EEF2F7]/90 px-5 pt-7 pb-4 backdrop-blur-md">
        <button
          type="button"
          onClick={handleBack}
          className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-white text-slate-700 shadow-xs transition-transform hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0A2A4A]/25 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100"
          aria-label="Kembali ke Dashboard"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>
        <h1 className="ml-3.5 text-lg font-bold text-slate-900">{t("student_class_title")}</h1>
      </header>

      <main className="mx-auto w-full max-w-lg space-y-5 p-5">
        {isLoading ? (
          <div role="status" aria-live="polite">
            <span className="sr-only">{t("student_class_loading")}</span>
            <ClassPageSkeleton />
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] border border-rose-100 bg-white p-8 text-center shadow-xs">
            <AlertCircle className="mb-3 size-9 text-rose-300" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-700">{t("student_class_load_error")}</p>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0A2A4A]/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {t("student_class_retry")}
            </button>
          </div>
        ) : !team ? (
          <div className="flex flex-col items-center justify-center rounded-[24px] border border-slate-100 bg-white p-8 text-center shadow-xs">
            <Users className="mb-3 size-10 text-slate-300" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-700">{t("student_class_empty_title")}</p>
            <p className="mt-1 text-xs text-slate-400">{t("student_class_empty_desc")}</p>
          </div>
        ) : (
          <>
            <section
              className="relative overflow-hidden rounded-[28px] bg-[#071A32] p-5 text-white shadow-[0_18px_40px_rgba(7,26,50,0.28)]"
              aria-label={team.name}
            >
              <div
                className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(180deg,transparent_0,transparent_22px,rgba(255,255,255,0.05)_22px,rgba(255,255,255,0.05)_23px)] opacity-40"
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 h-1.5 bg-[#1B7A4A]" aria-hidden="true" />

              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-[0.22em] text-[#D4A017] uppercase">
                    {t("student_class_eyebrow")}
                  </p>
                  <h2 className="mt-3 truncate text-[22px] font-black tracking-[0.14em] uppercase">
                    {team.name}
                  </h2>
                  <p className="mt-2 text-xs font-medium text-white/65">
                    {kit?.label || t("student_class_age_unknown")}
                    {team.is_active === false
                      ? ` · ${t("student_class_inactive_badge")}`
                      : ` · ${t("student_class_active_badge")}`}
                  </p>
                </div>

                {kit?.number ? (
                  <div className="flex shrink-0 flex-col items-center leading-none">
                    <span className="text-[10px] font-bold tracking-[0.2em] text-white/45">
                      {kit.prefix}
                    </span>
                    <span className="text-5xl font-black tabular-nums text-white">
                      {kit.number}
                    </span>
                  </div>
                ) : null}
              </div>

              <p className="relative z-10 mt-5 text-[11px] font-medium text-white/55">
                {`${staff.length} ${t("student_class_staff_count")}`}
                {isRosterLoading
                  ? null
                  : ` · ${classmates.length} ${t("student_class_teammates_count")}`}
              </p>
            </section>

            <section aria-labelledby="class-staff-title">
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 id="class-staff-title" className="text-sm font-bold text-slate-800">
                  {t("student_class_staff")}
                </h2>
                <span className="text-[11px] font-medium text-slate-400">{staff.length}</span>
              </div>

              {staff.length === 0 ? (
                <div className="rounded-[22px] border border-slate-100 bg-white p-6 text-center text-xs text-slate-400">
                  {t("student_class_staff_empty")}
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {staff.map((member) => (
                    <li key={member.id}>
                      <StaffCard staff={member} onSelect={openStaffDetail} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="class-teammates-title">
              <button
                type="button"
                onClick={handleOpenSquad}
                className="flex w-full cursor-pointer items-center justify-between rounded-[22px] border border-slate-100 bg-white p-4 text-left shadow-sm transition-transform hover:border-slate-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0A2A4A]/25 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                <span className="min-w-0">
                  <span
                    id="class-teammates-title"
                    className="block text-sm font-bold text-slate-800"
                  >
                    {t("student_class_teammates")}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {isRosterLoading
                      ? t("student_class_loading")
                      : `${classmates.length} ${t("student_class_teammates_count")}`}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-2">
                  {teammatePreview.length > 0 ? (
                    <span className="flex -space-x-2">
                      {teammatePreview.map((student) => {
                        const photo = getSquadStudentPhoto(student);
                        return (
                          <span
                            key={student.id || student.name}
                            className="size-8 overflow-hidden rounded-full border-2 border-white bg-slate-200"
                          >
                            {photo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={photo}
                                alt=""
                                className="size-full object-cover"
                              />
                            ) : (
                              <span className="flex size-full items-center justify-center text-[10px] font-bold text-slate-500">
                                {student.name.slice(0, 1)}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-500">
                    {t("student_class_open_squad")}
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </span>
                </span>
              </button>
            </section>
          </>
        )}
      </main>

      <MobileDock />

      <StaffDetailSheet
        open={Boolean(selectedStaff)}
        staff={selectedStaff}
        onClose={closeStaffDetail}
      />
    </div>
  );
}
