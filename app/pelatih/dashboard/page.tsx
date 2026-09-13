"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  useCoachProfile,
  useStaffOrCoachProfile,
  useCoachStudentLeaves,
} from "@/lib/api/coach/use-coach";
import { useEmployeeStudentLeaves, useEmployeeSessions } from "@/lib/api/employee/use-employee";
import { useCoachInjuries } from "@/lib/api/injuries/use-injuries";
import { useNotificationUnreadCount } from "@/lib/api/notifications/use-notifications";
import { useTranslation } from "@/store/i18n-store";
import { DashboardHeader } from "@/components/features/coach/dashboard/dashboard-header";
import { QuickActions } from "@/components/features/coach/dashboard/quick-actions";
import { DailySummary } from "@/components/features/coach/dashboard/daily-summary";
import { SchedulePreview } from "@/components/features/coach/dashboard/schedule-preview";
import { LeavePreview } from "@/components/features/coach/dashboard/leave-preview";
import { AnnouncementPreview } from "@/components/features/coach/dashboard/announcement-preview";
import { MaterialSessionDetail } from "@/components/features/coach/dashboard/material-session-detail";
import {
  getCoachAgeGroups,
  getCoachTeamBadges,
  getDateRange,
  resolveDashboardName,
  unwrapRecords,
} from "@/components/features/coach/dashboard/dashboard-helpers";
import type { DashboardLeave, DashboardProfile, DashboardRecord, DashboardSchedule } from "@/components/features/coach/dashboard/types";

export default function TeacherDashboardPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user) as DashboardRecord | undefined;
  const { t } = useTranslation();
  const { data: unreadCount = 0 } = useNotificationUnreadCount();
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const { data: coachProfileData } = useCoachProfile({ enabled: !isStaff });
  const { data: staffProfileData } = useStaffOrCoachProfile();
  const profile = (isStaff ? staffProfileData || coachProfileData : coachProfileData || staffProfileData) as DashboardProfile | undefined;
  const displayName = resolveDashboardName(user, profile, isStaff);
  const coachAgeGroups = useMemo(() => getCoachAgeGroups(profile, isStaff), [profile, isStaff]);
  const coachTeamBadges = useMemo(() => getCoachTeamBadges(profile, user), [profile, user]);

  const [selectedMaterialSession, setSelectedMaterialSession] = useState<DashboardSchedule | null>(null);
  const { data: materialDetail, isLoading: isMaterialLoading } = useSessionMaterial(
    selectedMaterialSession?.id ? String(selectedMaterialSession.id) : undefined
  );

  const { today, future } = useMemo(() => getDateRange(), []);
  const { data: rawCoachSchedules = [], isLoading: isCoachSchedulesLoading } = useCoachSchedules(
    {
      date_from: today,
      date_to: future,
      sort: "session_date",
    },
    { enabled: !isStaff }
  );
  const { data: rawEmpSessions = [], isLoading: isEmpSessionsLoading } = useEmployeeSessions(
    {
      date_from: today,
      date_to: future,
      sort: "session_date",
    },
    { enabled: isStaff }
  );
  const rawSchedules = isStaff ? rawEmpSessions : rawCoachSchedules;
  const isSchedulesLoading = isStaff ? isEmpSessionsLoading : isCoachSchedulesLoading;

  const schedules = useMemo<DashboardSchedule[]>(() => {
    const list = Array.isArray(rawSchedules)
      ? (rawSchedules as DashboardSchedule[])
      : Array.isArray((rawSchedules as any)?.data)
      ? ((rawSchedules as any).data as DashboardSchedule[])
      : [];
    const closestDate = list[0]?.session_date;
    return closestDate ? list.filter((schedule) => schedule.session_date === closestDate) : [];
  }, [rawSchedules]);

  const { data: rawCoachStudentLeaves, isLoading: isCoachLeavesLoading } = useCoachStudentLeaves(undefined, { enabled: !isStaff });
  const { data: rawEmpStudentLeaves, isLoading: isEmpLeavesLoading } = useEmployeeStudentLeaves(undefined, { enabled: isStaff });
  const rawStudentLeaves = isStaff ? rawEmpStudentLeaves : rawCoachStudentLeaves;
  const isStudentLeavesLoading = isStaff ? isEmpLeavesLoading : isCoachLeavesLoading;

  const studentLeaves = useMemo<DashboardLeave[]>(() => {
    const list = unwrapRecords(rawStudentLeaves) as DashboardLeave[];
    return [...list].sort((a, b) => {
      const timeA = new Date(a.created_at || a.start_date || a.date || 0).getTime();
      const timeB = new Date(b.created_at || b.start_date || b.date || 0).getTime();
      return timeB - timeA;
    });
  }, [rawStudentLeaves]);
  const pendingLeavesCount = useMemo(
    () =>
      studentLeaves.filter((leave) => {
        const status = String(leave.status || "").toLowerCase().trim();
        return !["approved", "disetujui", "accepted", "rejected", "ditolak"].includes(status);
      }).length,
    [studentLeaves]
  );

  const { data: rawCoachInjuries = [] } = useCoachInjuries();
  const pendingInjuriesCount = useMemo(() => {
    const list = Array.isArray(rawCoachInjuries)
      ? rawCoachInjuries
      : Array.isArray((rawCoachInjuries as any)?.data)
      ? (rawCoachInjuries as any).data
      : [];
    return list.filter((r: any) => String(r.status || "").toLowerCase().trim() === "pending").length;
  }, [rawCoachInjuries]);

  const closestDate = schedules[0]?.session_date;
  const scheduleTitle = closestDate === today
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
        avatarUrl={profile?.photo_url || profile?.avatar_url || user?.avatar_url}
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

        <section className="rounded-[24px] overflow-hidden shadow-sm relative h-36 border border-slate-100">
          <Image src="/poster1.jpg" alt="Banner Pelatih" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent flex flex-col justify-end p-4">
            <span className="bg-red-500/90 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full w-max mb-1.5 backdrop-blur-sm border border-red-400">
              {t("coach_dash_live")}
            </span>
            <p className="text-white text-sm font-semibold leading-snug">Persiapan Piala Gubernur KU-17</p>
          </div>
        </section>

        <DailySummary />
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
        <AnnouncementPreview onOpen={() => router.push("/pelatih/pengumuman/briefing-pelatih")} />
      </main>

      <MobileDock />
    </div>
  );
}
