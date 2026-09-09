import React from "react";
import { Award, ChevronRight, MapPin, Medal, Trophy, Users } from "lucide-react";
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
  const isSilver = item.achievementType === "silver";
  const isBronze = item.achievementType === "bronze";

  const rail = isSilver
    ? "from-slate-300 to-slate-500"
    : isBronze
      ? "from-amber-300 to-amber-700"
      : "from-sky-300 to-sky-600";
  const iconWrap = isSilver
    ? "bg-linear-to-br from-slate-50 to-slate-200 text-slate-600 ring-1 ring-slate-300/70"
    : isBronze
      ? "bg-linear-to-br from-amber-50 to-orange-200 text-amber-800 ring-1 ring-amber-300/70"
      : "bg-linear-to-br from-sky-50 to-sky-100 text-sky-700 ring-1 ring-sky-200";
  const badge = isSilver
    ? "bg-slate-800 text-white"
    : isBronze
      ? "bg-amber-800 text-white"
      : "bg-sky-700 text-white";

  return (
    <button
      type="button"
      onClick={() => onClick?.(item)}
      className="relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-[0_12px_30px_rgba(15,23,42,0.1)]"
    >
      <span className={`absolute inset-y-0 left-0 w-1.5 bg-linear-to-b ${rail}`} />

      <div
        className={`ml-1.5 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${iconWrap}`}
      >
        {isSilver || isBronze ? (
          <Medal className="h-7 w-7" aria-hidden />
        ) : (
          <Award className="h-7 w-7" aria-hidden />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
            {item.ku}
          </span>
          <span className="truncate text-[11px] text-slate-400">{item.date}</span>
        </div>

        <h3 className="mt-1 truncate text-sm font-bold tracking-tight text-slate-900">
          {item.title}
        </h3>
        <p className="mt-0.5 truncate text-[11px] text-slate-500">
          {t("student_tourney_team")}:{" "}
          <span className="font-medium text-slate-700">{item.teamName}</span>
        </p>

        <span
          className={`mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge}`}
        >
          <Medal className="h-3 w-3" aria-hidden />
          {t(getAchievementLabelKey(item.achievementType))}
        </span>
      </div>

      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
        <ChevronRight className="h-4 w-4" />
      </span>
    </button>
  );
}

export function ChampionCard({ item, onClick }: TurnamenCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onClick?.(item)}
      className="relative h-[132px] w-full overflow-hidden rounded-2xl text-left"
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

      <span className="absolute right-2.5 bottom-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-900">
        <ChevronRight className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}
