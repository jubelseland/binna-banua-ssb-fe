import React from "react";
import { Award, ChevronRight, MapPin, Trophy, Users } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { getAchievementLabelKey } from "@/lib/api/tournaments/tournaments.catalog";
import type { TournamentResult } from "@/lib/api/tournaments/tournaments.catalog";

export interface TournamentItem {
  id: string;
  title: string;
  date: string;
  ku: string;
  achievementType: TournamentResult;
  teamName: string;
  location: string;
  organizer: string;
  category: string;
  stats: string;
  matches: number;
}

interface TurnamenCardProps {
  item: TournamentItem;
  onClick?: (item: TournamentItem) => void;
}

export function TurnamenCard({ item, onClick }: TurnamenCardProps) {
  const { t } = useTranslation();
  const isGold = item.achievementType === "gold";
  const badgeStyle = isGold
    ? "bg-amber-50 text-amber-800 border-amber-200/80"
    : item.achievementType === "silver"
      ? "bg-slate-100 text-slate-700 border-slate-200"
      : "bg-sky-50 text-sky-700 border-sky-100";
  const iconBg = isGold
    ? "bg-amber-50 text-amber-500 border-amber-200"
    : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <div
      onClick={() => onClick?.(item)}
      className="bg-white border border-slate-100 hover:border-slate-200 p-4 sm:p-5 rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex items-center justify-between transition-all group cursor-pointer"
    >
      <div className="flex items-center space-x-3.5 flex-1 pr-3 min-w-0">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${iconBg}`}
        >
          {isGold ? (
            <Trophy className="w-6 h-6" aria-hidden />
          ) : (
            <Award className="w-6 h-6" aria-hidden />
          )}
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-0.5 rounded-md shrink-0">
              {item.ku}
            </span>
            <span className="text-[11px] font-normal text-slate-400 truncate">
              {item.date}
            </span>
          </div>

          <h3 className="text-sm sm:text-base font-bold text-slate-800 mt-1 group-hover:text-sky-600 transition-colors truncate">
            {item.title}
          </h3>
          <p className="text-xs text-slate-500 font-normal truncate mt-0.5">
            {t("student_tourney_team")}:{" "}
            <span className="text-slate-700 font-medium">{item.teamName}</span>
          </p>

          <div className="mt-2">
            <span className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-xl border ${badgeStyle}`}>
              {t(getAchievementLabelKey(item.achievementType))}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-0.5 text-xs font-semibold text-slate-400 group-hover:text-sky-600 transition-colors shrink-0">
        <span>{t("student_tourney_detail")}</span>
        <ChevronRight className="w-4 h-4" />
      </div>
    </div>
  );
}

export function ChampionCard({ item, onClick }: TurnamenCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onClick?.(item)}
      className="relative w-full overflow-hidden rounded-2xl text-left cursor-pointer h-[132px]"
    >
      <img
        src="/images/maskot/header.png"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[82%_center]"
      />
      <div className="absolute inset-0 bg-linear-to-r from-[#07070a] from-[8%] via-[#07070a]/82 via-[42%] to-transparent" />

      <div className="relative z-10 flex h-full w-[64%] flex-col justify-center py-3 pl-4 pr-2 text-white">
        <div className="flex items-center gap-1.5">
          <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold">
            {item.ku}
          </span>
          <span className="text-[10px] text-white/70">{item.date}</span>
        </div>

        <h3 className="mt-1 truncate text-sm font-bold tracking-tight">{item.title}</h3>

        <p className="mt-1 flex items-center gap-1 text-[10px] text-white/75">
          <Users className="h-3 w-3 shrink-0" aria-hidden />
          <span className="truncate">
            {t("student_tourney_team")}: {item.teamName}
          </span>
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/75">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden />
          <span className="truncate">{item.location}</span>
        </p>

        <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full border border-amber-400/70 bg-black/40 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
          <Trophy className="h-3 w-3" aria-hidden />
          {t(getAchievementLabelKey(item.achievementType))}
        </span>
      </div>

      <span className="absolute bottom-2.5 right-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-900">
        <ChevronRight className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}
