"use client";

import React, { useMemo } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Shield,
  UserRound,
  Users,
  Calendar,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { TeamPlayerCard } from "@/components/cards/TeamPlayerCard";
import { useTranslation } from "@/store/i18n-store";
import {
  formatKelompokUsia,
  useCoachSquadDetail,
  useCoachSquadStudents,
  useStaffOrCoachProfile,
} from "@/lib/api/coach/use-coach";
import type { TeamPlayer } from "@/lib/api/teams/teams.schemas";
import { useSectionBack } from "@/lib/nav/use-section-back";

interface PresetPlayer {
  id: string;
  name: string;
  number: number;
  position: string;
  is_captain?: boolean;
  photo_url?: string | null;
}

// Data Skuad & Kelas bawaan (selaras dengan halaman /pelatih/kelas)
const PRESET_CLASSES: Record<
  string,
  {
    title: string;
    ku: string;
    ageRange: string;
    headCoach: string;
    assistantCoach: string;
    schedule: string;
    players: PresetPlayer[];
  }
> = {
  "ku-7": {
    title: "Kelas KU-7 (Foundation)",
    ku: "KU-7",
    ageRange: "Usia 6 - 7 Tahun (Grassroot Foundation)",
    headCoach: "Bima Sakti",
    assistantCoach: "Paul Labile Pogba",
    schedule: "Senin & Rabu • 15:30 WITA",
    players: [
      { id: "p-01", name: "Muhammad Al-Fatih", number: 10, position: "Striker", is_captain: true },
      { id: "p-02", name: "Kenzo Pratama", number: 7, position: "Sayap Kanan" },
      { id: "p-03", name: "Raffa Ardiansyah", number: 1, position: "Kiper" },
      { id: "p-04", name: "Zidane Putra Ramadhan", number: 8, position: "Gelandang Tengah" },
      { id: "p-05", name: "Gibran Maulana", number: 4, position: "Bek Tengah" },
      { id: "p-06", name: "Arka Danendra", number: 6, position: "Gelandang Bertahan" },
      { id: "p-07", name: "Elvano Putra", number: 11, position: "Sayap Kiri" },
      { id: "p-08", name: "Malik Ibrahim", number: 2, position: "Bek Kanan" },
      { id: "p-09", name: "Fatih Al-Ghifari", number: 3, position: "Bek Kiri" },
      { id: "p-10", name: "Bintang Nusantara", number: 9, position: "Striker" },
      { id: "p-11", name: "Alvaro Rayyan", number: 5, position: "Bek Tengah" },
      { id: "p-12", name: "Daffa Ibnu", number: 12, position: "Gelandang" },
      { id: "p-13", name: "Azka Virendra", number: 14, position: "Bek" },
      { id: "p-14", name: "Rayhan Syahputra", number: 20, position: "Kiper Cadangan" },
      { id: "p-15", name: "Kenzie Alvaro", number: 17, position: "Penyerang" },
      { id: "p-16", name: "Naufal Atharizz", number: 18, position: "Gelandang" },
      { id: "p-17", name: "Faizan Malik", number: 19, position: "Sayap Kiri" },
      { id: "p-18", name: "Bryan Kevin", number: 21, position: "Bek" },
      { id: "p-19", name: "Athariz Calief", number: 22, position: "Gelandang" },
      { id: "p-20", name: "Ilyas Al-Baqir", number: 23, position: "Striker" },
      { id: "p-21", name: "Arkhan Kaka Jr.", number: 24, position: "Sayap Kanan" },
      { id: "p-22", name: "Reyhan Satria", number: 25, position: "Bek Kiri" },
    ],
  },
  "ku-10": {
    title: "Kelas KU-10 (Development)",
    ku: "KU-10",
    ageRange: "Usia 8 - 10 Tahun (Skill & Technique)",
    headCoach: "Indra Sjafri",
    assistantCoach: "Nova Arianto",
    schedule: "Selasa & Jumat • 15:30 WITA",
    players: [
      { id: "p-101", name: "Andik Vermansyah", number: 10, position: "Striker", is_captain: true },
      { id: "p-102", name: "Bima Sakti Jr.", number: 8, position: "Gelandang" },
      { id: "p-103", name: "Kurniawan Dwi", number: 9, position: "Striker" },
      { id: "p-104", name: "Ponaryo Pratama", number: 11, position: "Gelandang" },
      { id: "p-105", name: "Charis Yulianto", number: 4, position: "Bek Tengah" },
      { id: "p-106", name: "Markus Horison Jr.", number: 1, position: "Kiper" },
      { id: "p-107", name: "Savion Predovic", number: 7, position: "Sayap Kanan" },
      { id: "p-108", name: "Rizky Ridho Jr.", number: 5, position: "Bek Tengah" },
      { id: "p-109", name: "Pratama Arhan Jr.", number: 12, position: "Bek Kiri" },
      { id: "p-110", name: "Marselino Ferdinan Jr.", number: 6, position: "Gelandang" },
    ],
  },
  "ku-12": {
    title: "Kelas KU-12 & KU-13 (Tactical)",
    ku: "KU-12",
    ageRange: "Usia 11 - 13 Tahun (Tactical & Squad)",
    headCoach: "Coach Shin Tae-yong",
    assistantCoach: "Choi Ju-young",
    schedule: "Senin, Rabu & Jumat • 07:00 WITA",
    players: [
      { id: "p-201", name: "Asnawi Mangkualam", number: 14, position: "Bek Kanan", is_captain: true },
      { id: "p-202", name: "Witan Sulaeman", number: 8, position: "Sayap Kanan" },
      { id: "p-203", name: "Egy Maulana Vikri", number: 10, position: "Sayap Kiri" },
      { id: "p-204", name: "Ernando Ari", number: 1, position: "Kiper" },
      { id: "p-205", name: "Justin Hubner", number: 23, position: "Bek Tengah" },
      { id: "p-206", name: "Ivar Jenner", number: 6, position: "Gelandang Bertahan" },
      { id: "p-207", name: "Rafael Struick", number: 9, position: "Striker" },
      { id: "p-208", name: "Thom Haye", number: 19, position: "Gelandang Pengatur" },
    ],
  },
};

export default function CoachClassRosterPage() {
  const params = useParams();
  const { goBack } = useSectionBack();
  const { t } = useTranslation();

  const rawId = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "ku-7";
  const normalizedId = rawId.toLowerCase().trim();



  // 1. GET {{baseUrl}}{{apiBasePath}}/pwa/coach/squads/{{squadId}}
  const { data: squadDetail } = useCoachSquadDetail(rawId);

  // 2. GET {{baseUrl}}{{apiBasePath}}/pwa/coach/squads/{{squadId}}/students
  const { data: squadStudents, isLoading: isStudentsLoading } = useCoachSquadStudents(rawId);

  const { data: coachProfile } = useStaffOrCoachProfile();
  const coachName = coachProfile?.full_name || coachProfile?.name || "Pelatih";

  // Preset fallback
  const preset = PRESET_CLASSES[normalizedId] || {
    title: `Kelas ${rawId.toUpperCase()}`,
    ku: rawId.toUpperCase(),
    ageRange: "Kelompok Usia SSB",
    headCoach: "Pelatih Skuad",
    assistantCoach: "Asisten Pelatih",
    schedule: "Jadwal Latihan Reguler",
    players: PRESET_CLASSES["ku-7"].players,
  };

  // Format penamaan kelompok usia tanpa huruf K (misal U-7)
  const rawKu =
    squadDetail?.age_group ||
    squadDetail?.age_class ||
    squadDetail?.code ||
    preset.ku;
  const ageClassFormatted = formatKelompokUsia(rawKu);

  const squadTitle = squadDetail?.name || preset.title;
  const headCoach =
    squadDetail?.head_coach?.name ||
    squadDetail?.coach?.name ||
    preset.headCoach ||
    coachName;
  const schedule = squadDetail?.schedule || preset.schedule;

  // Kombinasikan data live API jika ada, atau gunakan preset lokal
  const players: TeamPlayer[] = useMemo(() => {
    if (Array.isArray(squadStudents) && squadStudents.length > 0) {
      return squadStudents.map((item: any, idx: number) => ({
        id: String(item.id || item.student?.id || `stu-${idx}`),
        student_id: item.student_id || item.student?.id,
        name: item.name || item.student?.name || `Pemain ${idx + 1}`,
        position:
          item.position ||
          item.posisi ||
          (idx === 0
            ? "Kiper"
            : idx % 3 === 0
            ? "Bek"
            : idx % 2 === 0
            ? "Gelandang"
            : "Striker"),
        number: item.jersey_number || item.number || idx + 1,
        is_captain: Boolean(item.is_captain || idx === 0),
        photo_url:
          item.photo_path ||
          item.photo_url ||
          item.student?.photo_path ||
          item.student?.photo_url ||
          null,
        is_me: false,
      }));
    }
    return preset.players.map((p) => ({
      id: p.id,
      student_id: p.id,
      name: p.name,
      position: p.position,
      number: p.number,
      is_captain: Boolean(p.is_captain),
      is_me: false,
      photo_url: p.photo_url ?? null,
    }));
  }, [squadStudents, preset]);

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* 1. STICKY HEADER DENGAN TOMBOL KEMBALI */}
      <div className="bg-white px-4 sm:px-5 pt-6 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center">
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0 shadow-2xs"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight truncate">
              Roster Pemain {ageClassFormatted}
            </h1>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              SSB Binna Banua • {squadTitle}
            </p>
          </div>
        </div>
      </div>

      {/* 2. BODY CONTENT (PERSIS LIST TIM & TRAINING DASHBOARD SISWA) */}
      <div className="p-4 sm:p-5 max-w-lg mx-auto w-full space-y-5">
        {/* HERO BANNER TIM (Persis Banner Gold/Amber di Halaman Siswa Tim) */}
        <div className="rounded-3xl p-5 text-white bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 shadow-lg shadow-amber-500/20 relative overflow-hidden">
          {/* Background Ambient Glow */}
          <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-center gap-4 relative z-10">
            <div className="w-13 h-13 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/30 shadow-inner">
              <Shield className="w-7 h-7 text-white drop-shadow-xs" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="font-extrabold text-base sm:text-lg tracking-tight leading-tight truncate">
                  {squadTitle}
                </h2>
                <span className="text-[10px] font-black bg-white/25 px-2 py-0.5 rounded-full border border-white/30 shrink-0 uppercase">
                  {ageClassFormatted}
                </span>
              </div>

              <p className="text-[11px] text-amber-100 font-medium leading-snug flex items-center gap-1.5 truncate">
                <UserRound className="w-3.5 h-3.5 shrink-0 text-amber-200" />
                <span>Pelatih Kepala: <strong className="text-white">{headCoach}</strong></span>
              </p>

              <p className="text-[10px] text-amber-200/90 font-medium mt-1 flex items-center gap-1.5 truncate">
                <Calendar className="w-3 h-3 shrink-0" />
                <span>{schedule}</span>
              </p>
            </div>
          </div>
        </div>

        {/* 3. DAFTAR PEMAIN (TEAM PLAYER CARDS) */}
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <span className="text-xs font-black text-slate-800 tracking-tight">
              {t("student_team_player_list") || "Daftar Pemain"}
            </span>
            <span className="text-[11px] font-black text-slate-600 bg-slate-200/80 px-2.5 py-0.5 rounded-lg">
              {players.length} {t("student_team_player_count") || "Pemain"}
            </span>
          </div>

          {isStudentsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-16 bg-white rounded-2xl border border-slate-100 animate-pulse" />
              ))}
            </div>
          ) : players.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-100 text-slate-400 shadow-xs">
              <Users className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-bold text-slate-700">Pemain Tidak Ditemukan</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Belum ada pemain yang terdaftar dalam kelas ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {players.map((player) => (
                <TeamPlayerCard
                  key={player.id}
                  player={player}
                  isCurrent={false}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MOBILE DOCK */}
      <MobileDock />
    </div>
  );
}
