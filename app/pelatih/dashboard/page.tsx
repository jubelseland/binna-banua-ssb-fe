/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  useCoachProfile,
  useStaffOrCoachProfile,
  useCoachStudentLeaves,
  useCoachSquads,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeStudentLeaves,
  useEmployeeSessions,
  useEmployeeLeaves,
  useEmployeeSquads,
} from "@/lib/api/employee/use-employee";
import { useCoachInjuries } from "@/lib/api/injuries/use-injuries";
import { useNotificationUnreadCount } from "@/lib/api/notifications/use-notifications";
import { useTranslation } from "@/store/i18n-store";
import { DashboardHeader } from "./_components/dashboard-header";
import { QuickActions } from "./_components/quick-actions";
import { DailySummary } from "./_components/daily-summary";
import { SchedulePreview } from "./_components/schedule-preview";
import { LeavePreview } from "./_components/leave-preview";
import { AnnouncementPreview } from "./_components/announcement-preview";
import { HomeBannerCarousel } from "@/components/features/student/home-banner-carousel";
import { MaterialSessionDetail } from "./_components/material-session-detail";
import {
  getCoachAgeGroups,
  getCoachTeamBadges,
  getDateRange,
  resolveDashboardName,
  unwrapRecords,
} from "./_utils/dashboard-helpers";
import type {
  DashboardLeave,
  DashboardProfile,
  DashboardRecord,
  DashboardSchedule,
} from "./_utils/types";
import {
  useUnreadInjuriesCount,
  useUnreadStudentLeavesCount,
  useUnreadEmployeeLeavesCount,
  markInjuriesAsSeen,
  markStudentLeavesAsSeen,
} from "@/lib/utils/coach-notification-tracker";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export default function TeacherDashboardPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user) as
    | DashboardRecord
    | undefined;
  const { t } = useTranslation();
  const { data: unreadCount = 0 } = useNotificationUnreadCount();
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" &&
      (user?.role === "employee" || user?.role === "admin"));

  const { data: coachProfileData } = useCoachProfile({ enabled: !isStaff });
  const { data: staffProfileData } = useStaffOrCoachProfile();
  const profile = (
    isStaff
      ? staffProfileData || coachProfileData
      : coachProfileData || staffProfileData
  ) as DashboardProfile | undefined;
  const displayName = resolveDashboardName(user, profile, isStaff);
  const coachAgeGroups = useMemo(
    () => getCoachAgeGroups(profile, isStaff),
    [profile, isStaff],
  );
  const coachTeamBadges = useMemo(
    () => getCoachTeamBadges(profile, user),
    [profile, user],
  );

  const [selectedMaterialSession, setSelectedMaterialSession] =
    useState<DashboardSchedule | null>(null);
  const { data: materialDetail, isLoading: isMaterialLoading } =
    useSessionMaterial(
      selectedMaterialSession?.id
        ? String(selectedMaterialSession.id)
        : undefined,
    );

  const { today, future } = useMemo(() => getDateRange(), []);
  const { data: rawCoachSchedules = [], isLoading: isCoachSchedulesLoading } =
    useCoachSchedules(
      {
        date_from: today,
        date_to: future,
        sort: "session_date",
      },
      { enabled: !isStaff },
    );
  const { data: rawEmpSessions = [], isLoading: isEmpSessionsLoading } =
    useEmployeeSessions(
      {
        date_from: today,
        date_to: future,
        sort: "session_date",
      },
      { enabled: isStaff },
    );
  const rawSchedules = isStaff ? rawEmpSessions : rawCoachSchedules;
  const isSchedulesLoading = isStaff
    ? isEmpSessionsLoading
    : isCoachSchedulesLoading;

  const schedules = useMemo<DashboardSchedule[]>(() => {
    const list = Array.isArray(rawSchedules)
      ? (rawSchedules as DashboardSchedule[])
      : Array.isArray((rawSchedules as any)?.data)
        ? ((rawSchedules as any).data as DashboardSchedule[])
        : [];
    const closestDate = list[0]?.session_date;
    return closestDate
      ? list.filter((schedule) => schedule.session_date === closestDate)
      : [];
  }, [rawSchedules]);

  const { data: rawCoachStudentLeaves, isLoading: isCoachLeavesLoading } =
    useCoachStudentLeaves(undefined, { enabled: !isStaff });
  const { data: rawEmpStudentLeaves, isLoading: isEmpLeavesLoading } =
    useEmployeeStudentLeaves(undefined, { enabled: isStaff });
  const rawStudentLeaves = isStaff
    ? rawEmpStudentLeaves
    : rawCoachStudentLeaves;
  const isStudentLeavesLoading = isStaff
    ? isEmpLeavesLoading
    : isCoachLeavesLoading;

  const studentLeaves = useMemo<DashboardLeave[]>(() => {
    const list = unwrapRecords(rawStudentLeaves) as DashboardLeave[];
    return [...list].sort((a, b) => {
      const timeA = new Date(
        a.created_at || a.start_date || a.date || 0,
      ).getTime();
      const timeB = new Date(
        b.created_at || b.start_date || b.date || 0,
      ).getTime();
      return timeB - timeA;
    });
  }, [rawStudentLeaves]);

  const { data: rawEmpLeaves } = useEmployeeLeaves(undefined);
  const employeeLeaves = useMemo<DashboardLeave[]>(() => {
    return unwrapRecords(rawEmpLeaves) as DashboardLeave[];
  }, [rawEmpLeaves]);

  const { data: rawCoachInjuries = [] } = useCoachInjuries();
  const injuriesList = useMemo(() => {
    const raw = rawCoachInjuries as unknown;
    return Array.isArray(raw)
      ? raw.filter(isRecord)
      : isRecord(raw) && Array.isArray(raw.data)
        ? raw.data.filter(isRecord)
        : [];
  }, [rawCoachInjuries]);

  const { data: rawCoachSquads = [], isLoading: isCoachSquadsLoading } =
    useCoachSquads({ enabled: !isStaff });
  const { data: rawEmpSquads = [], isLoading: isEmpSquadsLoading } =
    useEmployeeSquads(undefined, { enabled: isStaff });
  const rawSquadsData = isStaff ? rawEmpSquads : rawCoachSquads;
  const isSquadsLoading = isStaff ? isEmpSquadsLoading : isCoachSquadsLoading;

  const totalActivePlayers = useMemo(() => {
    const list = Array.isArray(rawSquadsData)
      ? rawSquadsData
      : Array.isArray((rawSquadsData as any)?.data)
        ? (rawSquadsData as any).data
        : Array.isArray((rawSquadsData as any)?.squads)
          ? (rawSquadsData as any).squads
          : [];
    return list.reduce((acc: number, sq: any) => {
      const count =
        typeof sq.students_count === "number"
          ? sq.students_count
          : typeof sq.total_students === "number"
            ? sq.total_students
            : Array.isArray(sq.students)
              ? sq.students.length
              : Array.isArray(sq.student_ids)
                ? sq.student_ids.length
                : 0;
      return acc + count;
    }, 0);
  }, [rawSquadsData]);

  const todaySession = schedules.find((s) => s.session_date === today);
  const presentPlayers = useMemo(() => {
    if (!todaySession) return 0;
    const atts =
      todaySession.attendances ||
      todaySession.attendance ||
      todaySession.student_attendances ||
      [];
    if (Array.isArray(atts)) {
      return atts.filter((a: any) =>
        ["present", "hadir", "completed"].includes(
          String(a.status || a.attendance_status || "").toLowerCase(),
        ),
      ).length;
    }
    return typeof todaySession.present_count === "number"
      ? todaySession.present_count
      : 0;
  }, [todaySession]);

  const unreadStudentLeaves = useUnreadStudentLeavesCount(studentLeaves);
  const unreadEmployeeLeaves = useUnreadEmployeeLeavesCount(employeeLeaves);
  const pendingLeavesCount = unreadStudentLeaves + unreadEmployeeLeaves;
  const pendingInjuriesCount = useUnreadInjuriesCount(injuriesList);

  const closestDate = schedules[0]?.session_date;
  const scheduleTitle =
    closestDate === today
      ? t("dash_today_schedule")
      : closestDate
        ? `${t("coach_dash_schedule_title")} (${new Date(closestDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })})`
        : t("coach_dash_schedule_title");

  if (selectedMaterialSession) {
    return (
      <MaterialSessionDetail
        session={selectedMaterialSession}
        material={materialDetail}
        isLoading={isMaterialLoading}
        onBack={() => setSelectedMaterialSession(null)}
      />
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      <DashboardHeader
        isStaff={isStaff}
        displayName={displayName}
        profile={profile}
        avatarUrl={
          profile?.photo_url || profile?.avatar_url || user?.avatar_url
        }
        coachAgeGroups={coachAgeGroups}
        coachTeamBadges={coachTeamBadges}
        unreadCount={unreadCount}
        onOpenNotifications={() => router.push("/pelatih/notifikasi")}
      />

      <main className="px-5 -mt-5 relative z-20 space-y-6">
        <QuickActions
          pendingLeavesCount={pendingLeavesCount}
          pendingInjuriesCount={pendingInjuriesCount}
          onOpenAttendance={() => router.push("/pelatih/absensi")}
          onOpenLeaves={() => router.push("/pelatih/izin")}
          onOpenMaterials={() => router.push("/pelatih/materi")}
          onOpenInjuries={() => router.push("/pelatih/cidera")}
        />

        <section className="overflow-hidden rounded-[24px] shadow-sm">
          <HomeBannerCarousel detailBasePath="/pelatih/banner" />
        </section>

        <DailySummary
          totalActivePlayers={totalActivePlayers}
          presentPlayers={presentPlayers}
          isLoading={isSquadsLoading || isSchedulesLoading}
        />
        <SchedulePreview
          schedules={schedules}
          isLoading={isSchedulesLoading}
          title={scheduleTitle}
          onOpenSchedule={() => router.push("/pelatih/jadwal")}
          onOpenMaterials={() => router.push("/pelatih/materi")}
          onOpenMaterial={setSelectedMaterialSession}
        />
        <LeavePreview
          leaves={studentLeaves}
          isLoading={isStudentLeavesLoading}
          onOpenLeaves={() => router.push("/pelatih/izin")}
        />
        <AnnouncementPreview
          onOpen={(id) => router.push(`/pelatih/pengumuman/${id}`)}
        />
      </main>

      <MobileDock />
    </div>
  );
}
