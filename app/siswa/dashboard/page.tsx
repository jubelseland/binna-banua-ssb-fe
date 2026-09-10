"use client";

import React, { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";
import { pathForMenuLabel } from "@/lib/nav/role-nav";
import {
  ClipboardCheck,
  CreditCard,
  Trophy,
  BarChart3,
  AlertTriangle,
  ShoppingBag,
  Presentation,
  LayoutGrid,
  CalendarDays,
  Award,
  Calendar,
  ChevronRight,
  FileText,
  Megaphone,
  MapPin,
  Bell,
  Newspaper,
  Activity,
  ArrowUpRight,
  Users,
  ShieldAlert,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useStudentSessions } from "@/lib/api/students/use-students";
import { useStudentTeam } from "@/lib/api/teams/use-teams";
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
  const { t } = useTranslation();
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

    const now = Date.now();
    const upcoming = sessions
      .filter((session) => getStudentSessionTimestamp(session) >= now)
      .sort(
        (left, right) =>
          getStudentSessionTimestamp(left) - getStudentSessionTimestamp(right),
      );

    return (upcoming.length > 0 ? upcoming : sessions).slice(0, 2);
  }, [studentSessionsResponse]);

  const handleItemClick = (title: string, customPath?: string) => {
    const path = customPath || pathForMenuLabel("student", title);
    if (path) {
      toast.success(`Membuka ${title}...`, { duration: 1000 });
      router.push(path);
      return;
    }

    toast.success(`Menu "${title}" Ditekan!`, {
      description:
        "Untuk saat ini berfokus pada eksplorasi antarmuka Beranda, Pembayaran, Akun, dan Absensi.",
      duration: 2500,
    });
  };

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
                src="/bb.png"
                alt="Logo SSB Binna Banua"
                className="w-full h-full object-cover rounded-full bg-white"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-xs sm:text-sm tracking-wide leading-tight drop-shadow truncate">
                SSB Binna Banua
              </span>
              <span className="text-[9px] sm:text-[10px] text-sky-100 font-medium opacity-90 truncate">
                Angkatan 2010 (U-16)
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
                onClick={() =>
                  handleItemClick("Membership Premium", "/siswa/premium")
                }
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

        {/* TOURNAMENT BANNER POSTER (MURNI TANPA BALOK HITAM) */}
        <div className="relative z-10 w-full rounded-2xl overflow-hidden shadow-md border border-white/20 mt-2">
          <img
            src="/poster1.jpg"
            alt="Poster Turnamen Resmi"
            className="w-full h-auto block"
          />
        </div>
      </div>

      {/* FLOATING STATS SUMMARY CARD */}
      <div className="-mt-14 px-5 z-20 relative mb-6">
        <div className="w-full bg-white rounded-2xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-slate-100 flex items-center justify-between">
          {/* Tingkat Kehadiran */}
          <div
            onClick={() =>
              handleItemClick(t("dash_attendance"), "/siswa/absensi")
            }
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
            onClick={() =>
              handleItemClick(t("dash_spp_arrears"), "/siswa/pembayaran")
            }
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
                onClick={() => handleItemClick(item.label, item.path)}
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
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-5 relative overflow-hidden shadow-lg shadow-blue-600/20">
          <div className="relative z-10 text-white">
            <div className="flex items-center gap-1.5 mb-2 opacity-90">
              <Megaphone className="w-4 h-4 text-yellow-300" />
              <span className="text-[10px] font-bold tracking-wider text-yellow-300 uppercase">
                Info SSB
              </span>
            </div>
            <h4 className="text-lg font-bold leading-tight mb-2">
              Pendaftaran Turnamen Musim Panas 2026 Dibuka!
            </h4>
            <p className="text-xs text-blue-100 mb-4 opacity-90 leading-relaxed pr-8">
              Segera daftarkan diri pada seleksi internal akademi dan jadilah
              juara mewakili Binna Banua.
            </p>
            <button
              onClick={() =>
                router.push("/siswa/pengumuman/turnamen-musim-panas")
              }
              className="bg-white text-blue-700 hover:bg-slate-50 transition-colors font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1 w-fit shadow-sm cursor-pointer"
            >
              Lihat Detail <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          {/* Ornamen Megaphone Transparan di belakang */}
          <Megaphone className="absolute -bottom-6 -right-4 w-32 h-32 text-white opacity-10 -rotate-12" />
        </div>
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
