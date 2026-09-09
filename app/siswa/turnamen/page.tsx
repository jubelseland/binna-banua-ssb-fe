"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { Trophy, ArrowLeft, Medal, Award } from "lucide-react";
import { TurnamenCard, ChampionCard } from "@/components/cards/TurnamenCard";
import { useTranslation } from "@/store/i18n-store";
import { useStudentAchievements } from "@/lib/api/achievements/use-achievements";
import {
  summarizeAchievements,
  toAchievementCardItem,
} from "@/lib/api/achievements/achievements.catalog";

export default function StudentTournamentPage() {
  const router = useRouter();
  const { t, lang } = useTranslation();
  const { data: achievements = [], isLoading, isError, refetch } = useStudentAchievements();

  const tournaments = useMemo(
    () => achievements.map((item) => toAchievementCardItem(item, lang)),
    [achievements, lang],
  );

  const record = summarizeAchievements(tournaments);
  const championCards = tournaments.filter((item) => item.achievementType === "gold");
  const otherTournaments = tournaments.filter((item) => item.achievementType !== "gold");

  const handleOpenDetail = (id: string) => {
    router.push(`/siswa/turnamen/${id}`);
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-transparent font-sans text-slate-800 select-none">
      <div className="pointer-events-none fixed bottom-0 left-1/2 z-[1] h-28 w-full max-w-md -translate-x-1/2 overflow-hidden">
        <img
          src="/images/maskot/bg.png"
          alt=""
          className="h-full w-full object-cover object-[center_82%]"
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col pb-28">
        <div className="relative h-[210px] shrink-0 overflow-hidden">
          <img
            src="/images/maskot/champ.png"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[80%_center]"
          />
          <div className="absolute inset-0 bg-linear-to-r from-[#07153d]/92 via-[#07153d]/48 to-transparent" />

          <button
            onClick={() => router.push("/siswa/dashboard")}
            className="absolute left-4 top-7 z-10 w-10 h-10 rounded-full bg-black/25 hover:bg-black/35 backdrop-blur-sm flex items-center justify-center text-white transition-all cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="absolute left-5 top-[62px] right-[36%]">
            <h1 className="text-[22px] font-bold leading-[1.2] tracking-tight text-white">
              {t("student_tourney_title_list")}
            </h1>
            <p className="mt-2 max-w-[220px] text-[11px] leading-relaxed text-white/80">
              {t("student_tourney_hero_subtitle")}
            </p>
          </div>
        </div>

        <div className="relative z-10 px-5 -mt-6">
          <div className="rounded-3xl border border-slate-100 bg-white px-1.5 py-2 shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
            <div className="grid grid-cols-3 divide-x divide-slate-100">
              <div className="flex items-center justify-center gap-2 px-2">
                <Trophy className="h-5 w-5 shrink-0 text-amber-500" aria-hidden />
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-none tabular-nums text-amber-600">
                    {record.juara1}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {t("student_tourney_stat_champions")}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 px-2">
                <Medal className="h-5 w-5 shrink-0 text-sky-700" aria-hidden />
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-none tabular-nums text-slate-900">
                    {record.juara2}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {t("student_tourney_stat_runners")}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 px-2">
                <Award className="h-5 w-5 shrink-0 text-slate-500" aria-hidden />
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-none tabular-nums text-slate-900">
                    {record.prestasi}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {t("student_tourney_stat_honours")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-3 px-5 pt-4">
          {isLoading ? (
            <div className="space-y-3" aria-busy>
              <p className="sr-only">{t("student_tourney_loading")}</p>
              <div className="h-[132px] rounded-2xl bg-slate-200/70 animate-pulse" />
              <div className="h-24 rounded-2xl bg-slate-200/70 animate-pulse" />
            </div>
          ) : isError ? (
            <button
              type="button"
              onClick={() => refetch()}
              className="w-full rounded-2xl border border-rose-100 bg-rose-50 px-4 py-5 text-center text-sm font-medium text-rose-700"
            >
              {t("student_tourney_load_error")}
            </button>
          ) : tournaments.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white/90 px-4 py-8 text-center text-sm text-slate-500">
              {t("student_tourney_empty")}
            </div>
          ) : (
            <>
              {championCards.map((item) => (
                <ChampionCard
                  key={item.id}
                  item={item}
                  onClick={(card) => handleOpenDetail(card.id)}
                />
              ))}

              {otherTournaments.map((item) => (
                <TurnamenCard
                  key={item.id}
                  item={item}
                  onClick={(card) => handleOpenDetail(card.id)}
                />
              ))}
            </>
          )}
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
