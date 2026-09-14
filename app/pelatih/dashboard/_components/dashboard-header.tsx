"use client";

import { Bell, BookOpen } from "lucide-react";
import Image from "next/image";
import { useTranslation } from "@/store/i18n-store";
import { resolveAvatarUrl } from "@/lib/auth/config";
import type { DashboardProfile } from "../_utils/types";

type DashboardHeaderProps = {
  isStaff: boolean;
  displayName: string;
  profile?: DashboardProfile;
  avatarUrl?: string;
  coachAgeGroups: string;
  coachTeamBadges: string[];
  unreadCount?: number;
  onOpenNotifications: () => void;
};

export function DashboardHeader({
  isStaff,
  displayName,
  profile,
  avatarUrl,
  coachAgeGroups,
  coachTeamBadges,
  unreadCount = 0,
  onOpenNotifications,
}: DashboardHeaderProps) {
  const { t } = useTranslation();
  const heading = isStaff
    ? displayName.toLowerCase().startsWith("staff")
      ? displayName
      : `Staff ${displayName}`
    : displayName.toLowerCase().startsWith("coach")
    ? displayName
    : `Coach ${displayName}`;

  const roleTitle = isStaff
    ? "Bidang Operasional"
    : coachTeamBadges.length > 0
    ? "Tim & Kelas Binaan"
    : coachAgeGroups && coachAgeGroups !== "-"
    ? "Kelompok Usia"
    : t("coach_dash_spec");

  const badges = isStaff
    ? [profile?.position || profile?.role || "Staf Operasional"].filter(Boolean)
    : coachTeamBadges.length > 0
    ? coachTeamBadges
    : [
        profile?.license || profile?.lisensi,
        profile?.specialization || profile?.spesialisasi,
        coachAgeGroups !== "-" ? coachAgeGroups : null,
      ].filter(Boolean) as string[];

  return (
    <div className="relative bg-[#1546a0] rounded-b-[36px] px-6 pt-9 pb-11 overflow-hidden shadow-lg border-b border-blue-900/40">
      <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute top-16 -left-12 w-44 h-44 bg-blue-400/15 rounded-full blur-xl pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="relative w-14 h-14 rounded-full border-2 border-white/80 p-0.5 shadow-md flex-shrink-0 bg-white/10 overflow-hidden">
            <div className="relative w-full h-full rounded-full overflow-hidden bg-slate-200">
              <Image
                fill
                unoptimized
                src={resolveAvatarUrl(avatarUrl)}
                alt={isStaff ? "Avatar Admin" : "Avatar Pelatih"}
                sizes="56px"
                className="object-cover rounded-full"
                onError={(event) => {
                  event.currentTarget.src = "/agim.png";
                }}
              />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-blue-100 text-xs font-medium mb-0.5">{t("coach_dash_morning")}</p>
            <h1 className="text-white text-lg sm:text-xl font-extrabold tracking-tight truncate drop-shadow-xs">
              {heading}
            </h1>
          </div>
        </div>

        <div className="relative flex-shrink-0 ml-2">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center border border-white/20 text-white transition-all cursor-pointer shadow-xs"
            aria-label="Notifikasi"
          >
            <Bell className="w-5 h-5" />
          </button>
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-red-500 rounded-full border-2 border-[#1546a0] flex items-center justify-center text-[8px] font-black text-white shadow-xs">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-5 relative z-10">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col shadow-inner">
          <div className="flex items-center text-blue-100 text-xs font-medium space-x-2 mb-2">
            <BookOpen className="w-4 h-4 text-blue-200" />
            <span>{roleTitle}</span>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            {badges.map((badge, index) => (
              <span
                key={`${badge}-${index}`}
                className="bg-blue-600/70 px-3.5 py-1 rounded-full text-xs font-bold text-white border border-blue-400/40 shadow-xs"
              >
                {badge}
              </span>
            ))}
          </div>
          <div className="flex justify-between items-center pt-2.5 border-t border-white/15">
            <span className="text-[10px] text-blue-200 uppercase font-bold tracking-wider">
              {isStaff ? "AKSES STAFF" : t("coach_dash_headcoach") || "PELATIH TIM"}
            </span>
            <span className="text-white font-black text-sm tracking-tight">{coachAgeGroups}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
