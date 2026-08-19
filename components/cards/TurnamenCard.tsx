import React from "react";
import { Trophy, Award, ChevronRight } from "lucide-react";

export interface TournamentItem {
  id: string;
  title: string;
  date: string;
  ku: string; // Kelompok Umur e.g. KU-15
  achievement: string; // e.g. Juara 1
  achievementType: "gold" | "silver" | "bronze" | "participation";
  teamName: string;
  location: string;
  organizer: string;
  category: string;
  stats: string;
}

interface TurnamenCardProps {
  item: TournamentItem;
  onClick?: (item: TournamentItem) => void;
}

export function TurnamenCard({ item, onClick }: TurnamenCardProps) {
  let badgeStyle = "bg-sky-50 text-sky-700 border-sky-100 font-medium";
  let iconBg = "bg-sky-50 text-sky-600 border-sky-100";

  if (item.achievementType === "gold") {
    badgeStyle = "bg-amber-50 text-amber-700 border-amber-200/80 font-semibold";
    iconBg = "bg-amber-50 text-amber-500 border-amber-200";
  } else if (item.achievementType === "silver") {
    badgeStyle = "bg-slate-100 text-slate-700 border-slate-200 font-semibold";
    iconBg = "bg-slate-100 text-slate-600 border-slate-200";
  }

  return (
    <div
      onClick={() => onClick?.(item)}
      className="bg-white border border-slate-100 hover:border-sky-200 p-4 sm:p-5 rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] flex items-center justify-between transition-all group cursor-pointer"
    >
      <div className="flex items-center space-x-3.5 flex-1 pr-3 min-w-0">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 border group-hover:scale-105 transition-transform ${iconBg}`}>
          {item.achievementType === "gold" ? (
            <Trophy className="w-6 h-6 text-amber-500" />
          ) : (
            <Award className="w-6 h-6 text-slate-600" />
          )}
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-0.5 rounded-md flex-shrink-0">
              {item.ku}
            </span>
            <span className="text-[11px] font-normal text-slate-400 truncate">
              • {item.date}
            </span>
          </div>

          <h3 className="text-sm sm:text-base font-bold text-slate-800 mt-1 group-hover:text-sky-600 transition-colors truncate">
            {item.title}
          </h3>
          <p className="text-xs text-slate-500 font-normal truncate mt-0.5">
            Tim: <span className="text-slate-700 font-medium">{item.teamName}</span>
          </p>

          <div className="mt-2">
            <span className={`inline-block text-[11px] px-2.5 py-1 rounded-xl border ${badgeStyle}`}>
              {item.achievement}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-0.5 text-xs font-semibold text-slate-400 group-hover:text-sky-600 transition-colors flex-shrink-0">
        <span>Detail</span>
        <ChevronRight className="w-4 h-4" />
      </div>
    </div>
  );
}
