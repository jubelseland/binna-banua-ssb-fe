"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";
import {
  ClipboardCheck,
  CreditCard,
  Trophy,
  BarChart3,
  ShoppingBag,
  Presentation,
  LayoutGrid,
  Award,
  Calendar,
  ChevronRight,
  FileText,
  Megaphone,
  MapPin,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useStudentSessions } from "@/lib/api/students/use-students";
import { useStudentTeam } from "@/lib/api/teams/use-teams";
import { useAnnouncements, useSsbProfile } from "@/lib/api/home/use-home";
import {
  getAnnouncementContent,
  getAnnouncementTitle,
  isAnnouncementVisibleForActor,
  stripHtml,
} from "@/lib/api/home/home.catalog";
import { HomeBannerCarousel } from "@/components/features/student/home-banner-carousel";
import {
  createStudentCoachNameMap,
  getStudentSessionTimestamp,
  resolveStudentSessionCoach,
  resolveStudentSessionLocation,
  resolveStudentSessionTime,
  resolveStudentSessionTitle,
  unwrapStudentSessions,
} from "@/lib/api/students/student-session.utils";

export default function StudentDashboardPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user);
  const { t, lang } = useTranslation();
  const [dashboardNow] = useState(() => Date.now());
  const { data: ssbProfile } = useSsbProfile();
  const { data: announcementsResponse, isLoading: isAnnouncementsLoading, isError: isAnnouncementsError } =
    useAnnouncements({ per_page: 15 });
  const { data: studentSessionsResponse } = useStudentSessions();
  const { data: studentTeam } = useStudentTeam({
    id: user?.id,
    name: user?.name,
  });
  const coachNamesById = useMemo(
    () => createStudentCoachNameMap(studentTeam),
    [studentTeam],
  );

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

  const handleItemClick = (path: string) => {
    router.push(path);
  };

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

  return (
    <div className="flex flex-col w-full min-h-screen bg-white text-slate-800 pb-28">
      {/* HEADER GRADIENT AREA */}
      <div className="relative bg-[#0D47A1] pt-10 px-5 pb-20 text-white overflow-hidden rounded-b-[28px] shadow-sm">
        {/* Dekorasi background halus */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-8 top-1/2 w-40 h-40 bg-white/5 rounded-full blur-xl pointer-events-none" />

        {/* Top Header Row */}
        <div className="flex items-center justify-between z-10 relative mb-6 gap-2">
          {/* Logo & SSB Name */}
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-emerald-400 to-yellow-400 p-0.5 shadow-md flex items-center justify-center overflow-hidden flex-shrink-0">
              <img
                src={ssbImage}
                alt={`Logo ${ssbName}`}
                className="w-full h-full object-cover rounded-full bg-white"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-xs sm:text-sm tracking-wide leading-tight drop-shadow truncate">
                {ssbName}
              </span>
              <span className="text-[9px] sm:text-[10px] text-sky-100 font-medium opacity-90 truncate">
                Portal pemain
              </span>
            </div>
          </div>

          {/* User Profile Right */}
          <div className="flex items-center space-x-2 sm:space-x-2.5 flex-shrink-0">
            <div className="flex flex-col items-end">
              <span className="font-bold text-xs sm:text-sm leading-tight text-white drop-shadow">
                {user?.name ?? "Pemain"}
              </span>
              <button
                onClick={() => handleItemClick("/siswa/premium")}
                className="mt-0.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center shadow-sm transition-all whitespace-nowrap"
              >
                <span>Utama &gt;</span>
              </button>
            </div>
            {/* Avatar */}
            <div
              onClick={() => router.push(`/siswa/dashboard/akun`)}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 border-white shadow-md overflow-hidden bg-sky-200 flex items-center justify-center flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
              title="Buka Akun Profil"
            >
              <img
                src={user?.avatar_url ?? "/agim.png"}
                alt="Avatar Profil"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* HOME BANNERS DARI API */}
        <div className="relative z-10 mt-2 w-full">
          <HomeBannerCarousel />
        </div>
      </div>

      {/* FLOATING STATS SUMMARY CARD */}
      <div className="-mt-14 px-5 z-20 relative mb-6">
        <div className="w-full bg-white rounded-2xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-slate-100 flex items-center justify-between">
          {/* Tingkat Kehadiran */}
          <div
            onClick={() => handleItemClick("/siswa/absensi")}
            className="flex items-center space-x-3 flex-1 pl-1 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-xl shadow-sm border border-sky-100 group-hover:scale-105 transition-transform">
              <Award className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-slate-400 leading-tight">
                {t("dash_attendance")}
              </span>
              <span className="text-base font-black text-slate-800 tracking-tight leading-tight">
                95.0%
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">
                ↑ 90.0% di Aug-23
              </span>
            </div>
          </div>

          {/* Vertical Divider */}
          <div className="h-10 w-px bg-slate-100 mx-2" />

          {/* Tunggakan SPP */}
          <div
            onClick={() => handleItemClick("/siswa/pembayaran")}
            className="flex items-center space-x-3 flex-1 pr-1 cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-xl shadow-sm border border-sky-100 group-hover:scale-105 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-slate-400 leading-tight">
                {t("dash_spp_arrears")}
              </span>
              <span className="text-base font-black text-slate-800 tracking-tight leading-tight">
                Rp 350.000
              </span>
              <span className="text-[10px] text-amber-600 font-semibold mt-0.5">
                • 2 {t("dash_active_bills")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION MENU TERPADU */}
      <div className="px-5 mb-8">
        <h3 className="text-base font-bold text-slate-800 mb-3.5">
          {t("dash_menu_title")}
        </h3>
        <div className="grid grid-cols-4 gap-y-6 gap-x-2 text-center">
          {[
            {
              label: t("dash_menu_attendance"),
              icon: ClipboardCheck,
              color: "text-orange-500",
              path: "/siswa/absensi",
            },
            {
              label: t("dash_menu_permit"),
              icon: FileText,
              color: "text-blue-600",
              path: "/siswa/izin",
            },
            {
              label: t("dash_menu_spp"),
              icon: CreditCard,
              color: "text-sky-500",
              path: "/siswa/pembayaran",
            },
            {
              label: t("dash_menu_tournament"),
              icon: Trophy,
              color: "text-amber-500",
              path: "/siswa/turnamen",
            },
            {
              label: t("dash_menu_report"),
              icon: BarChart3,
              color: "text-emerald-500",
              path: "/siswa/raport",
            },
            {
              label: t("dash_menu_class"),
              icon: Presentation,
              color: "text-orange-500",
              path: "/siswa/kelas",
            },
            {
              label: t("dash_menu_merchandise"),
              icon: ShoppingBag,
              color: "text-purple-500",
              path: "/siswa/merchandise",
            },
            {
              label: t("dash_menu_others"),
              icon: LayoutGrid,
              color: "text-slate-500",
              path: "/siswa/lainnya",
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                onClick={() => handleItemClick(item.path)}
                className="flex flex-col items-center group cursor-pointer"
              >
                <div className="w-13 h-13 sm:w-14 sm:h-14 bg-sky-50/90 hover:bg-sky-100/80 active:scale-95 transition-all duration-150 rounded-[20px] flex items-center justify-center shadow-[0_2px_8px_rgba(2,132,199,0.06)] border border-sky-100 mb-1.5">
                  <Icon
                    className={`w-6 h-6 ${item.color} transition-transform duration-200 group-hover:scale-110`}
                  />
                </div>
                <span className="text-[12px] font-semibold text-slate-700 leading-tight">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION PENGUMUMAN (BANNER) */}
      <div className="px-5 mb-8">
        {isAnnouncementsLoading ? (
          <div className="h-44 animate-pulse rounded-3xl bg-slate-100" aria-label="Memuat pengumuman" />
        ) : isAnnouncementsError ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
            <Megaphone className="mx-auto mb-2 h-6 w-6 text-slate-300" aria-hidden="true" />
            <p className="text-xs font-semibold text-slate-500">Pengumuman belum dapat dimuat</p>
          </div>
        ) : latestAnnouncement ? (
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 p-5 shadow-lg shadow-blue-600/20">
            <div className="relative z-10 text-white">
              <div className="mb-2 flex items-center gap-1.5 opacity-90">
                <Megaphone className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-300">
                  {t("dash_announcement")}
                </span>
              </div>
              <h4 className="mb-2 line-clamp-2 text-lg font-bold leading-tight">
                {announcementTitle}
              </h4>
              <p className="mb-4 line-clamp-2 pr-8 text-xs leading-relaxed text-blue-100 opacity-90">
                {announcementExcerpt || "Buka detail untuk membaca pengumuman lengkap."}
              </p>
              <button
                type="button"
                onClick={() => router.push(`/siswa/pengumuman/${latestAnnouncement.id}`)}
                className="flex w-fit cursor-pointer items-center gap-1 rounded-xl bg-white px-4 py-2 text-xs font-bold text-blue-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-blue-700"
              >
                Lihat Detail <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <Megaphone className="pointer-events-none absolute -bottom-6 -right-4 h-32 w-32 -rotate-12 text-white opacity-10" aria-hidden="true" />
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center">
            <Megaphone className="mx-auto mb-2 h-6 w-6 text-slate-300" aria-hidden="true" />
            <p className="text-xs font-semibold text-slate-500">Belum ada pengumuman</p>
            <p className="mt-1 text-[11px] text-slate-400">Info terbaru dari SSB akan tampil di sini.</p>
          </div>
        )}
      </div>

      {/* SECTION JADWAL LATIHAN HARI INI */}
      <div className="px-5 mb-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-800">
            {t("dash_today_schedule")}
          </h3>
          <button
            onClick={() => router.push(`/siswa/jadwal`)}
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 transition-colors cursor-pointer"
          >
            {t("dash_see_all")}
          </button>
        </div>

        <div className="space-y-3">
          {dashboardSessions.length > 0 ? (
            dashboardSessions.map((session, index) => {
              const time = resolveStudentSessionTime(session);
              const coach = resolveStudentSessionCoach(session, coachNamesById);
              const location = resolveStudentSessionLocation(session);

              return (
                <div
                  key={String(session.id || `session-${index}`)}
                  onClick={() => router.push(`/siswa/jadwal`)}
                  className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center gap-4 shadow-sm hover:border-sky-200 transition-colors cursor-pointer group"
                >
                  <div className="bg-sky-50 text-sky-700 w-14 flex flex-col items-center justify-center py-2.5 rounded-xl border border-sky-100 flex-shrink-0 group-hover:bg-sky-100 transition-colors">
                    <span className="text-sm font-bold leading-none">
                      {time.split(" - ")[0]}
                    </span>
                    <span className="text-[9px] font-semibold uppercase tracking-wide mt-1">
                      WIB
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-bold text-slate-800 truncate mb-1 group-hover:text-sky-700 transition-colors">
                      {resolveStudentSessionTitle(session)}
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                        {coach === "-" ? "Pelatih belum ditentukan" : coach}
                      </span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1.5 truncate">
                        <MapPin className="w-3 h-3 text-slate-300 flex-shrink-0" />
                        {location}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-400">
              Belum ada jadwal latihan.
            </div>
          )}
        </div>
      </div>
      <MobileDock />
    </div>
  );
}
