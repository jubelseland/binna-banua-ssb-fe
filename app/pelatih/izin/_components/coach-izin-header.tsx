"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, Plus, Briefcase } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { ViewScope } from "../_utils";

interface CoachIzinHeaderProps {
  viewScope: ViewScope;
  onViewScopeChange: (scope: ViewScope) => void;
  onRefresh: () => void;
  isRefetching: boolean;
  onOpenCreateLeave: () => void;
  unreadStudentCount: number;
  unreadEmployeeCount: number;
}

export function CoachIzinHeader({
  viewScope,
  onViewScopeChange,
  onRefresh,
  isRefetching,
  onOpenCreateLeave,
  unreadStudentCount,
  unreadEmployeeCount,
}: CoachIzinHeaderProps) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <div className="relative bg-[#0D47A1] px-5 pt-8 pb-16 overflow-hidden shadow-md">
      <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex items-start justify-between relative z-10">
        <div className="flex items-start space-x-3 flex-1 min-w-0">
          <button
            onClick={() => router.push("/pelatih/dashboard")}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all shadow-sm cursor-pointer flex-shrink-0 mt-0.5"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-white tracking-tight leading-tight">
              {viewScope === "pegawai"
                ? "Cuti & Izin Pegawai"
                : t("coach_leave_management") || "Persetujuan Izin Siswa"}
            </h1>
            <p className="text-[11px] text-blue-200 font-medium mt-0.5 leading-snug">
              {viewScope === "pegawai"
                ? "Kelola & ajukan permohonan izin/cuti kerja Anda"
                : t("coach_leave_desc") || "Kelola permohonan izin & sakit siswa binaan"}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 flex-shrink-0 ml-3">
          {viewScope === "pegawai" && (
            <button
              type="button"
              onClick={onOpenCreateLeave}
              className="h-10 px-3.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-emerald-900/20 active:scale-95 transition-all cursor-pointer border border-emerald-400/50"
            >
              <Plus className="w-4 h-4" />
              <span>Ajukan</span>
            </button>
          )}

          <button
            onClick={onRefresh}
            disabled={isRefetching}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* TOGGLE SCOPE PILL (IZIN SISWA VS CUTI PEGAWAI) */}
      <div className="relative z-10 mt-5 flex p-1 bg-black/25 backdrop-blur-md rounded-2xl border border-white/15">
        <button
          type="button"
          onClick={() => onViewScopeChange("siswa")}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
            viewScope === "siswa"
              ? "bg-white text-blue-900 shadow-md"
              : "text-white/80 hover:text-white"
          }`}
        >
          <span>Izin Siswa</span>
          {unreadStudentCount > 0 && (
            <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
              {unreadStudentCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => onViewScopeChange("pegawai")}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
            viewScope === "pegawai"
              ? "bg-white text-blue-900 shadow-md"
              : "text-white/80 hover:text-white"
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>Cuti Pegawai</span>
          {unreadEmployeeCount > 0 && (
            <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
              {unreadEmployeeCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
