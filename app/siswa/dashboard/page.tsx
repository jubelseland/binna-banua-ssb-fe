"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { HomeBannerCarousel } from "@/components/features/student/home-banner-carousel";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { useAnnouncements, useSsbProfile } from "@/lib/api/home/use-home";
import {
  getAnnouncementContent,
  getAnnouncementTitle,
  isAnnouncementVisibleForActor,
  stripHtml,
} from "@/lib/api/home/home.catalog";
import { sumPendingAmount } from "@/lib/api/payments/payments.catalog";
import { useStudentPayments } from "@/lib/api/payments/use-payments";
import {
  useStudentAttendanceSummary,
  useStudentSessions,
} from "@/lib/api/students/use-students";
import { useStudentTeam } from "@/lib/api/teams/use-teams";
import {
  createStudentCoachNameMap,
  getStudentSessionTimestamp,
  unwrapStudentSessions,
} from "@/lib/api/students/student-session.utils";
import { DashboardAnnouncement } from "./_components/dashboard-announcement";
import { DashboardHeader } from "./_components/dashboard-header";
import { DashboardMenu } from "./_components/dashboard-menu";
import { DashboardSchedule } from "./_components/dashboard-schedule";
import { DashboardSummary } from "./_components/dashboard-summary";
import { getStudentAttendanceSummaryView } from "./_utils/attendance-summary";

export default function StudentDashboardPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user);
  const { lang } = useTranslation();
  const [dashboardNow] = useState(() => Date.now());
  const dashboardPeriod = useMemo(() => {
    const date = new Date(dashboardNow);
    return { month: date.getMonth() + 1, year: date.getFullYear() };
  }, [dashboardNow]);
  const { data: ssbProfile } = useSsbProfile();
  const { data: attendanceSummaryResponse } = useStudentAttendanceSummary(dashboardPeriod);
  const { data: paymentsResponse } = useStudentPayments();
  const {
    data: announcementsResponse,
    isLoading: isAnnouncementsLoading,
    isError: isAnnouncementsError,
  } = useAnnouncements({ per_page: 15 });
  const { data: studentSessionsResponse } = useStudentSessions();
  const { data: studentTeam } = useStudentTeam({
    id: user?.id,
    name: user?.name,
  });
  const coachNamesById = useMemo(
    () => createStudentCoachNameMap(studentTeam),
    [studentTeam],
  );
  const attendanceSummary = useMemo(
    () => getStudentAttendanceSummaryView(attendanceSummaryResponse),
    [attendanceSummaryResponse],
  );
  const paymentSummary = useMemo(() => {
    if (!paymentsResponse) return { total: null, activeBills: null };

    const pendingBills = paymentsResponse.pending ?? [];
    return {
      total: sumPendingAmount(pendingBills),
      activeBills: pendingBills.length,
    };
  }, [paymentsResponse]);

  const dashboardSessions = useMemo(() => {
    const sessions = unwrapStudentSessions(studentSessionsResponse);
    if (sessions.length === 0) return [];

    const upcoming = sessions
      .filter((session) => getStudentSessionTimestamp(session) >= dashboardNow)
      .sort(
        (left, right) =>
          getStudentSessionTimestamp(left) - getStudentSessionTimestamp(right),
      );

    return (upcoming.length > 0 ? upcoming : sessions).slice(0, 2);
  }, [dashboardNow, studentSessionsResponse]);

  const visibleAnnouncements = useMemo(
    () =>
      (announcementsResponse?.data ?? []).filter((announcement) =>
        isAnnouncementVisibleForActor(
          announcement,
          user?.active_actor || user?.role,
        ),
      ),
    [announcementsResponse?.data, user?.active_actor, user?.role],
  );
  const latestAnnouncement = visibleAnnouncements[0] ?? null;
  const ssbName = ssbProfile?.name?.trim() || "SSB Binna Banua";
  const ssbImage = ssbProfile?.image?.trim() || "/bb.png";
  const announcementTitle = latestAnnouncement
    ? getAnnouncementTitle(latestAnnouncement, lang)
    : "";
  const announcementExcerpt = latestAnnouncement
    ? stripHtml(getAnnouncementContent(latestAnnouncement, lang))
    : "";

  const navigate = (path: string) => router.push(path);

  return (
    <div className="flex flex-col w-full min-h-screen bg-white text-slate-800 pb-28">
      <DashboardHeader
        ssbName={ssbName}
        ssbImage={ssbImage}
        userName={user?.name ?? "Pemain"}
        avatarSrc={resolveAvatarUrl(user?.avatar_url)}
        onOpenPremium={() => navigate("/siswa/premium")}
        onOpenProfile={() => navigate("/siswa/dashboard/akun")}
      >
        <HomeBannerCarousel />
      </DashboardHeader>

      <DashboardSummary
        attendancePercentage={attendanceSummary.percentageLabel}
        paymentTotal={paymentSummary.total}
        activeBills={paymentSummary.activeBills}
        onOpenAttendance={() => navigate("/siswa/absensi")}
        onOpenPayments={() => navigate("/siswa/pembayaran")}
      />
      <DashboardMenu onNavigate={navigate} />
      <DashboardAnnouncement
        isLoading={isAnnouncementsLoading}
        isError={isAnnouncementsError}
        title={announcementTitle}
        excerpt={announcementExcerpt}
        onOpen={() => {
          if (latestAnnouncement) navigate(`/siswa/pengumuman/${latestAnnouncement.id}`);
        }}
      />
      <DashboardSchedule
        sessions={dashboardSessions}
        coachNamesById={coachNamesById}
        onOpenSchedule={() => navigate("/siswa/jadwal")}
      />
      <MobileDock />
    </div>
  );
}
