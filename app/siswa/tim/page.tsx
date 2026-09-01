"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, User, Shield, Target, Trophy } from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";

interface Player {
  id: string;
  name: string;
  position: string;
  number: number;
  isCaptain?: boolean;
}

const DUMMY_ELITE: Player[] = [
  { id: "e1", name: "Andik Vermansyah", position: "Striker", number: 10, isCaptain: true },
  { id: "e2", name: "Bima Sakti", position: "Gelandang", number: 8 },
  { id: "e3", name: "Kurniawan D.Y.", position: "Striker", number: 9 },
  { id: "e4", name: "Ponaryo Astaman", position: "Gelandang", number: 11 },
  { id: "e5", name: "Charis Yulianto", position: "Bek Tengah", number: 4 },
  { id: "e6", name: "Kurnia Meiga", position: "Kiper", number: 1 },
  { id: "e7", name: "Savion Predovic", position: "Sayap Kanan", number: 7 },
];

const DUMMY_TRAINING: Player[] = [
  { id: "t1", name: "Syamsir Alam", position: "Striker", number: 21 },
  { id: "t2", name: "Evan Dimas", position: "Gelandang", number: 6 },
  { id: "t3", name: "Ryuji Utomo", position: "Bek", number: 14 },
  { id: "t4", name: "M. Riyandi", position: "Kiper", number: 12 },
  { id: "t5", name: "Saddil Ramdani", position: "Sayap Kiri", number: 17 },
];

import { useTranslation } from "@/store/i18n-store";

export default function TeamRosterPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<"utama" | "training">("utama");

  const players = activeTab === "utama" ? DUMMY_ELITE : DUMMY_TRAINING;

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-24">
      {/* HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center space-x-3.5">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-900 leading-tight">
          {t("student_team_title")}
        </h1>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full space-y-6">

        {/* TABS CONTROLLER */}
        <div className="flex bg-slate-200/60 p-1.5 rounded-2xl relative">
          <div
            className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white rounded-xl shadow-sm transition-all duration-300 ease-in-out ${activeTab === 'utama' ? 'left-1.5' : 'translate-x-full left-[4.5px]'}`}
          />

          <button
            onClick={() => setActiveTab("utama")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 relative z-10 text-xs font-bold transition-colors duration-300 ${activeTab === 'utama' ? 'text-amber-600' : 'text-slate-500'}`}
          >
            <Trophy className="w-4 h-4" />
            {t("student_team_main")}
          </button>

          <button
            onClick={() => setActiveTab("training")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 relative z-10 text-xs font-bold transition-colors duration-300 ${activeTab === 'training' ? 'text-emerald-600' : 'text-slate-500'}`}
          >
            <Target className="w-4 h-4" />
            {t("student_team_training")}
          </button>
        </div>

        {/* DYNAMIC BANNER */}
        <div className={`rounded-2xl p-4 flex gap-4 items-center text-white transition-all duration-300 ${activeTab === 'utama' ? 'bg-gradient-to-r from-amber-500 to-yellow-600 shadow-lg shadow-amber-500/20' : 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20'}`}>
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-wide">
              {activeTab === 'utama' ? t("student_team_main_title") : t("student_team_training_title")}
            </h3>
            <p className="text-[11px] text-white/90 leading-snug mt-0.5 pr-2">
              {activeTab === 'utama'
                ? t("student_team_main_desc")
                : t("student_team_training_desc")}
            </p>
          </div>
        </div>

        {/* ROSTER LIST */}
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1 mb-1">
            <span className="text-xs font-bold text-slate-800">{t("student_team_player_list")}</span>
            <span className="text-[11px] font-bold text-slate-400 bg-slate-200 px-2 py-0.5 rounded-md">
              {players.length} {t("student_team_player_count")}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {players.map((player) => (
              <div
                key={player.id}
                className="bg-white p-3 rounded-2xl border border-slate-100 flex items-center gap-3 shadow-sm hover:border-blue-200 transition-colors group"
              >
                {/* PHOTO PLACEHOLDER */}
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border ${activeTab === 'utama' ? 'bg-amber-50 border-amber-100 text-amber-500 group-hover:bg-amber-100' : 'bg-emerald-50 border-emerald-100 text-emerald-500 group-hover:bg-emerald-100'} transition-colors relative`}>
                  <User className="w-5 h-5" />
                  {/* Nomor punggung melayang */}
                  <div className="absolute -bottom-1 -right-1 bg-slate-800 text-white text-[9px] font-black w-5 h-5 rounded-md flex items-center justify-center border-2 border-white shadow-sm">
                    {player.number}
                  </div>
                </div>

                {/* DETAILS */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <h4 className="text-sm font-bold text-slate-800 truncate">
                      {player.name}
                    </h4>
                    {player.isCaptain && (
                      <span className="text-[9px] font-black bg-red-500 text-white px-1.5 py-0.5 rounded uppercase tracking-wider">
                        C
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-medium text-slate-500">
                    {player.position}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      <MobileDock />
    </div>
  );
}
