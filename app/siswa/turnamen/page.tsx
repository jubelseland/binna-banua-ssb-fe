"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  Trophy,
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Building2,
  Medal,
  Activity,
  Award,
} from "lucide-react";
import {
  TurnamenCard,
  ChampionCard,
  TournamentItem,
} from "@/components/cards/TurnamenCard";
import { useTranslation } from "@/store/i18n-store";
import {
  getAchievementLabelKey,
  summarizeTournamentRecord,
} from "@/lib/api/tournaments/tournaments.catalog";

export default function StudentTournamentPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [currentView, setCurrentView] = useState<"list" | "detail">("list");
  const [selectedTournament, setSelectedTournament] =
    useState<TournamentItem | null>(null);

  const tournaments: TournamentItem[] = [
    {
      id: "t-1",
      title: "GRIIS Road To Asia 2025",
      date: "30 September 2025",
      ku: "KU-15",
      achievementType: "gold",
      teamName: "Binna Banua Squad A",
      location: "Stadion Pakansari, Bogor",
      organizer: "GRIIS Football Federation & PSSI",
      category: "Turnamen Internasional Youth",
      stats: "6 pertandingan · 4 gol · 3 assist",
      matches: 6,
    },
    {
      id: "t-2",
      title: "Anniv SSB Maja Raya Cup",
      date: "27 Agustus 2025",
      ku: "KU-13",
      achievementType: "silver",
      teamName: "Binna Banua FC",
      location: "Maja Raya Sports Center, Lebaksatu",
      organizer: "ASPROV PSSI Banten & SSB Maja",
      category: "Kejuaraan Antar SSB Jawa-Bali",
      stats: "5 pertandingan · 2 gol · 1 assist",
      matches: 5,
    },
  ];

  const record = summarizeTournamentRecord(tournaments);
  const champion =
    tournaments.find((item) => item.achievementType === "gold") ?? null;
  const otherTournaments = tournaments.filter(
    (item) => item.id !== champion?.id,
  );

  const handleOpenDetail = (item: TournamentItem) => {
    setSelectedTournament(item);
    setCurrentView("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    if (currentView === "detail") {
      setCurrentView("list");
      return;
    }
    router.push("/siswa/dashboard");
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-white font-sans text-slate-800 select-none">
      {currentView === "list" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-40 overflow-hidden rounded-t-[36px]">
          <img
            src="/images/maskot/bg.png"
            alt=""
            className="h-full w-full object-cover object-bottom"
          />
          <div className="absolute inset-0 bg-linear-to-b from-white via-white/55 to-transparent" />
        </div>
      )}
      {currentView === "detail" && (
        <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100">
          <div className="flex items-center space-x-3.5">
            <button
              onClick={handleBack}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-slate-900">
              {t("student_tourney_title_detail")}
            </h1>
          </div>
        </div>
      )}

      <div
        className={`relative z-10 mx-auto flex w-full max-w-lg flex-1 flex-col ${currentView === "list" ? "" : "p-5"}`}
      >
        {currentView === "list" && (
          <div className="flex flex-1 flex-col animate-in slide-in-from-left-4 fade-in duration-200">
            <div className="relative h-[210px] shrink-0 overflow-hidden">
              <img
                src="/images/maskot/champ.png"
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-[80%_center]"
              />
              <div className="absolute inset-0 bg-linear-to-r from-[#07153d]/92 via-[#07153d]/48 to-transparent" />

              <button
                onClick={handleBack}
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

            <div className="relative z-10 -mt-7 rounded-t-[32px] bg-white px-5 pt-0 pb-5">
              <div className="-mt-5 rounded-3xl border border-slate-100 bg-white px-1.5 py-2 shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
                <div className="grid grid-cols-3 divide-x divide-slate-100">
                  <div className="flex items-center justify-center gap-2 px-2">
                    <Trophy
                      className="h-5 w-5 shrink-0 text-amber-500"
                      aria-hidden
                    />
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
                    <Medal
                      className="h-5 w-5 shrink-0 text-sky-700"
                      aria-hidden
                    />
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
                    <Award
                      className="h-5 w-5 shrink-0 text-slate-500"
                      aria-hidden
                    />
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

              <div className="space-y-3 pt-4 pb-5">
                {champion && (
                  <ChampionCard item={champion} onClick={handleOpenDetail} />
                )}

                {otherTournaments.map((item) => (
                  <TurnamenCard
                    key={item.id}
                    item={item}
                    onClick={handleOpenDetail}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {currentView === "detail" && selectedTournament && (
          <div className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-200">
            <div className="bg-white border border-slate-100 rounded-3xl p-5 text-center shadow-xs relative overflow-hidden">
              {selectedTournament.id === "t-1" ? (
                <div className="rounded-2xl overflow-hidden border border-slate-200 mb-4 w-full">
                  <img
                    src="/poster1.jpg"
                    alt=""
                    className="w-full h-auto block mx-auto"
                  />
                </div>
              ) : (
                <div className="w-20 h-20 bg-linear-to-tr from-amber-400 to-amber-200 rounded-3xl mx-auto flex items-center justify-center mb-4">
                  <Trophy className="w-10 h-10 text-slate-900" />
                </div>
              )}

              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {selectedTournament.title}
              </h2>

              <div className="mt-2">
                <span className="inline-block bg-amber-50 text-amber-800 font-semibold text-xs sm:text-sm px-4 py-1.5 rounded-full border border-amber-200/80">
                  {t(
                    getAchievementLabelKey(selectedTournament.achievementType),
                  )}
                </span>
              </div>

              <p className="text-xs text-slate-500 font-normal mt-3">
                {t("student_tourney_registered")}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-400 px-1">
                {t("student_tourney_spec_title")}
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
                  <Medal className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_cat_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.category}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_squad_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.ku} · {selectedTournament.teamName}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_org_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.organizer}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_loc_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.location}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase block tracking-wider">
                    {t("student_tourney_date_label")}
                  </span>
                  <span className="text-sm font-semibold text-slate-800 mt-0.5 block">
                    {selectedTournament.date}
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-900 flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5" aria-hidden />
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-amber-400 uppercase block tracking-wider">
                    {t("student_tourney_perf_label")}
                  </span>
                  <span className="text-sm font-semibold text-white mt-0.5 block">
                    {selectedTournament.stats}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-center text-slate-400 pt-2">
              {t("student_tourney_back_hint")}
            </div>
          </div>
        )}
      </div>

      <MobileDock />
    </div>
  );
}
