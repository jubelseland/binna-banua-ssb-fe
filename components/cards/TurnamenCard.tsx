import React from "react";
import { ChevronRight, MapPin, Trophy, Users } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { AchievementCardItem } from "@/lib/api/achievements/achievements.catalog";
import { getAchievementLabelKey } from "@/lib/api/tournaments/tournaments.catalog";

export type TournamentItem = AchievementCardItem;

interface TurnamenCardProps {
  item: TournamentItem;
  onClick?: (item: TournamentItem) => void;
}

function rankRing(type: TournamentItem["achievementType"]) {
  if (type === "gold") return "ring-amber-400";
  if (type === "silver") return "ring-slate-300";
  if (type === "bronze") return "ring-amber-700";
  return "ring-sky-400";
}

function rankBadge(type: TournamentItem["achievementType"]) {
  if (type === "gold") return "border-amber-400/70 text-amber-300";
  if (type === "silver") return "border-slate-200/80 text-slate-100";
  if (type === "bronze") return "border-amber-500/70 text-amber-200";
  return "border-sky-300/70 text-sky-200";
}

export function ChampionCard({ item, onClick }: TurnamenCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onClick?.(item)}
      className={`relative h-[132px] w-full overflow-hidden rounded-2xl text-left ring-1 ring-inset ${rankRing(item.achievementType)}`}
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

        <span
          className={`mt-2 inline-flex w-fit items-center gap-1 rounded-full border bg-black/40 px-2 py-0.5 text-[10px] font-semibold ${rankBadge(item.achievementType)}`}
        >
          <Trophy className="h-3 w-3" aria-hidden />
          {item.rankLabel || t(getAchievementLabelKey(item.achievementType))}
        </span>
      </div>

      <span className="absolute right-2.5 bottom-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-900">
        <ChevronRight className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

export function TurnamenCard(props: TurnamenCardProps) {
  return <ChampionCard {...props} />;
}
