"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useCoachSchedules, useOpenCoachSession, useCloseCoachSession } from "@/lib/api/schedules/use-schedules";
import { useCoachSquads, useCoachProfile, formatKelompokUsia } from "@/lib/api/coach/use-coach";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import { CoachSessionQrModal } from "@/components/features/schedules/coach-session-qr-modal";
import { AdminRescheduleModal } from "@/components/features/schedules/admin-reschedule-modal";
import { AdminCancelSessionModal } from "@/components/features/schedules/admin-cancel-session-modal";
import { useEmployeeSessionFilters, useEmployeeSquads, useEmployeeSessions } from "@/lib/api/employee/use-employee";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { type SquadItem } from "@/lib/api/coach/coach-attendance.types";
import {
  ArrowLeft,
  Calendar,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  CalendarDays,
  Trophy,
  MapPin,
  Clock,
  User,
  Users,
  BookOpen,
  ClipboardCheck,
  PlayCircle,
  CheckCircle2,
  XCircle,
  QrCode,
  CalendarClock,
  Copy,
  X,
  Sparkles,
  Layers,
  Search,
  Flame,
  ShieldCheck,
  UserCheck,
  Pencil,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";

// =========================================================
// TYPES & CONSTANTS
// =========================================================
export type FilterScope = "weekly" | "monthly" | "period";
export type DayStatus = "completed" | "opened" | "material" | "cancelled" | "none";

export function getTeamBadgeDetails(teamName: string) {
  return {
    icon: Users,
    iconBg: "bg-[#0D47A1] text-white",
  };
}

export interface TrainingSession {
  id: string;
  sessionDate: string; // "YYYY-MM-DD"
  rawDate: Date;
  dateStr: string;
  dayName: string;
  fullDate: string;
  time: string;
  location: string;
  ku: string;
  squad_id?: string | number;
  squadId?: string | number;
  squad?: any;
  coach: string;
  materi: string;
  isToday: boolean;
  periodName: string;
  status: "scheduled" | "opened" | "completed" | "cancelled";
  rawSession?: any;
  hasCoachAttended?: boolean;
}


/**
 * Menyelesaikan nama KU dan Tim dari field squad_id (misal: "u12-utama" -> "U 12 (Tim Utama)", objek squad, atau apiSquads)
 */
export function resolveSquadNameFromId(
  squadIdOrData: any,
  squadObj?: any,
  fallbackKu?: string,
  apiSquads?: any[],
  sessionObj?: any,
  ageClassMap?: Map<string, string>
): string {
  // 1. Prioritas Utama: Ambil dari field age_class.name (sesuai spesifikasi backend)
  const extractAgeClassName = (obj: any) => {
    if (!obj || typeof obj !== "object") return "";
    return (
      obj.age_class?.name ||
      obj.age_class?.title ||
      obj.ageClass?.name ||
      obj.ageClass?.title ||
      obj.age_class_name ||
      obj.ageClassName ||
      (typeof obj.age_class === "string" ? obj.age_class : "")
    );
  };

  const directAge =
    extractAgeClassName(sessionObj) ||
    extractAgeClassName(squadObj) ||
    extractAgeClassName(squadIdOrData) ||
    extractAgeClassName(sessionObj?.squad) ||
    extractAgeClassName(sessionObj?.batch);

  if (directAge && typeof directAge === "string" && directAge.trim()) {
    return directAge.trim();
  }

  // 2. Cek via ageClassMap jika ada id kelompok usia
  const targetAgeClassId =
    sessionObj?.age_class_id ||
    sessionObj?.ageClassId ||
    squadObj?.age_class_id ||
    squadObj?.ageClassId ||
    (squadIdOrData && typeof squadIdOrData === "object" ? (squadIdOrData.age_class_id || squadIdOrData.ageClassId) : "");

  if (targetAgeClassId && ageClassMap && ageClassMap.has(String(targetAgeClassId))) {
    const mapped = ageClassMap.get(String(targetAgeClassId));
    if (mapped) return mapped;
  }

  // 3. Cocokkan dengan daftar skuad API (apiSquads)
  const rawId = String(
    squadIdOrData?.id ?? squadIdOrData?.squad_id ?? squadIdOrData ?? squadObj?.id ?? squadObj?.squad_id ?? ""
  ).trim();

  if (Array.isArray(apiSquads) && apiSquads.length > 0 && rawId) {
    const apiMatch = apiSquads.find(
      (sq: any) =>
        String(sq.id) === rawId ||
        String(sq.squad_id) === rawId ||
        String(sq.slug || "").toLowerCase() === rawId.toLowerCase() ||
        String(sq.code || "").toLowerCase() === rawId.toLowerCase() ||
        String(sq.name || "").toLowerCase().includes(rawId.toLowerCase())
    );
    if (apiMatch) {
      const matchAge =
        extractAgeClassName(apiMatch) ||
        (apiMatch.age_class_id && ageClassMap ? ageClassMap.get(String(apiMatch.age_class_id)) : "") ||
        apiMatch.ku ||
        apiMatch.age_group ||
        apiMatch.age_category ||
        "";
      if (matchAge && typeof matchAge === "string" && matchAge.trim()) {
        return matchAge.trim();
      }
    }
  }

  // 4. Cek fallback dari properti skuad (ku, age_category, age_group)
  if (squadObj && typeof squadObj === "object") {
    const ku = squadObj.ku || squadObj.age_category || squadObj.age_group || "";
    if (ku) return ku;
    if (squadObj.name) return squadObj.name;
  }

  if (squadIdOrData && typeof squadIdOrData === "object") {
    const ku = squadIdOrData.ku || squadIdOrData.age_category || squadIdOrData.age_group || "";
    if (ku) return ku;
    if (squadIdOrData.name) return squadIdOrData.name;
  }

  if (fallbackKu) {
    return fallbackKu;
  }

  return rawId ? `Skuad #${rawId}` : "";
}

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

const MONTH_SHORT_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const DAY_SHORT_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// =========================================================
// HELPER UTILITIES
// =========================================================
function formatToIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(trimmed)) return true;
  return false;
}

function resolveSessionTime(sch: any): string {
  if (sch.start_time && sch.end_time) {
    return `${String(sch.start_time).substring(0, 5)} - ${String(sch.end_time).substring(0, 5)} WIB`;
  }
  if (sch.start_time) {
    return `${String(sch.start_time).substring(0, 5)} WIB`;
  }
  if (sch.time || sch.jam) {
    return String(sch.time || sch.jam);
  }
  return "-";
}

function resolveSessionStatus(sch: any): "scheduled" | "opened" | "completed" | "cancelled" {
  const rawStatus = String(sch.status || "").toLowerCase().trim();
  const isCancelled =
    rawStatus === "cancelled" ||
    rawStatus === "canceled" ||
    rawStatus === "batal" ||
    rawStatus === "dibatalkan" ||
    Boolean(sch.is_cancelled || sch.is_canceled || sch.cancelled_at || sch.canceled_at);

  if (isCancelled) return "cancelled";

  const isCompleted =
    rawStatus === "completed" ||
    rawStatus === "selesai" ||
    Boolean(sch.attendance_closed_at || sch.is_completed);

  if (isCompleted) return "completed";

  const isOpened =
    rawStatus === "opened" ||
    rawStatus === "open" ||
    rawStatus === "in_progress" ||
    rawStatus === "ongoing" ||
    rawStatus === "dibuka" ||
    (Boolean(sch.attendance_opened_at) && !sch.attendance_closed_at) ||
    Boolean(sch.is_opened);

  if (isOpened) return "opened";

  return "scheduled";
}

// =========================================================
// REUSABLE SUB-COMPONENTS
// =========================================================

function StatusLegend() {
  return (
    <div className="flex items-center justify-center flex-wrap gap-x-4 sm:gap-x-5 gap-y-2 text-xs font-medium text-slate-600 pt-3.5 mt-2 border-t border-slate-100">
      <div className="flex items-center space-x-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
        <span>Terjadwal</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0" />
        <span>Berlangsung</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0" />
        <span>Selesai</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] shrink-0" />
        <span>Di Batalkan</span>
      </div>
    </div>
  );
}

interface MonthCalendarProps {
  currentMonthDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  selectedDay: string | null;
  onSelectDay: (iso: string | null, dayNum?: number) => void;
  allSessions: TrainingSession[];
  monthTitle: string;
  headerBanner?: React.ReactNode;
}

function MonthCalendarView({
  onPrevMonth,
  onNextMonth,
  selectedDay,
  onSelectDay,
  allSessions,
  monthTitle,
  currentMonthDate,
  headerBanner,
}: MonthCalendarProps) {
  const gridCells = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Min, 1 = Sen
    const mondayOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    const totalDays = new Date(year, month + 1, 0).getDate();

    const cells: { dateNum: number | null; dateIso: string | null; dayStatus: DayStatus }[] = [];

    for (let i = 0; i < mondayOffset; i++) {
      cells.push({ dateNum: null, dateIso: null, dayStatus: "none" });
    }

    for (let day = 1; day <= totalDays; day++) {
      const d = new Date(year, month, day);
      const iso = formatToIsoDate(d);
      const matching = allSessions.filter((s) => s.sessionDate === iso);

      let dayStatus: DayStatus = "none";
      if (matching.some((s) => s.status === "opened")) {
        dayStatus = "opened";
      } else if (matching.some((s) => s.status === "completed")) {
        dayStatus = "completed";
      } else if (matching.some((s) => s.status === "cancelled")) {
        const hasActive = matching.some((s) => s.status !== "cancelled");
        dayStatus = hasActive ? "material" : "cancelled";
      } else if (matching.length > 0) {
        dayStatus = "material";
      }

      cells.push({ dateNum: day, dateIso: iso, dayStatus });
    }

    return cells;
  }, [currentMonthDate, allSessions]);

  return (
    <div className="bg-slate-50/80 border border-slate-100 rounded-3xl p-4 shadow-xs space-y-3">
      {headerBanner}

      <div className="flex items-center justify-between px-1">
        <button
          onClick={onPrevMonth}
          className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
          aria-label="Bulan Sebelumnya"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
          {monthTitle}
        </h2>

        <button
          onClick={onNextMonth}
          className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
          aria-label="Bulan Berikutnya"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="pt-1">
        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase pb-2">
          <span>Sen</span>
          <span>Sel</span>
          <span>Rab</span>
          <span>Kam</span>
          <span>Jum</span>
          <span>Sab</span>
          <span>Min</span>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {gridCells.map((cell, idx) => {
            if (cell.dateNum === null) {
              return <div key={`empty-${idx}`} className="h-9 w-full" />;
            }

            const isSelected = selectedDay === cell.dateIso;

            return (
              <button
                key={cell.dateIso}
                onClick={() => onSelectDay(isSelected ? null : cell.dateIso, cell.dateNum!)}
                className={`h-9 w-full rounded-xl text-xs font-semibold flex flex-col items-center justify-center relative transition-all cursor-pointer ${
                  isSelected
                    ? "bg-slate-950 text-white shadow-xs font-bold scale-105"
                    : "text-slate-700 hover:bg-slate-200/60"
                }`}
              >
                <span>{cell.dateNum}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 transition-all ${
                    cell.dayStatus === "opened"
                      ? "bg-amber-500"
                      : cell.dayStatus === "completed"
                      ? "bg-emerald-500"
                      : cell.dayStatus === "cancelled"
                      ? "bg-rose-500"
                      : cell.dayStatus === "material"
                      ? "bg-sky-500"
                      : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <StatusLegend />
    </div>
  );
}

function sessionStatusLabel(status: TrainingSession["status"], t: (key: DictionaryKey) => string) {
  if (status === "cancelled") return t("student_schedule_status_cancelled");
  if (status === "opened") return t("student_schedule_status_opened");
  if (status === "completed") return t("student_schedule_status_completed");
  return t("student_schedule_status_material");
}

function CoachSessionCard({
  item,
  isSelected,
  onOpenMateri,
  onOpenSession,
  onCompleteSession,
  onViewAttendance,
  onShowQr,
  onOpenAbsensi,
  isAdmin,
  onReschedule,
  onCancel,
}: {
  item: TrainingSession;
  isSelected: boolean;
  onOpenMateri: (item: TrainingSession) => void;
  onOpenSession?: (item: TrainingSession) => void;
  onCompleteSession?: (item: TrainingSession) => void;
  onViewAttendance?: (item: TrainingSession) => void;
  onShowQr?: (item: TrainingSession) => void;
  onOpenAbsensi?: (item: TrainingSession) => void;
  isAdmin?: boolean;
  onReschedule?: (item: TrainingSession) => void;
  onCancel?: (item: TrainingSession) => void;
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const hasMateri = Boolean(item.materi && item.materi !== "-");
  const handleOpenSession = onOpenSession || onOpenAbsensi;
  const [activeQrSession, setActiveQrSession] = useState<TrainingSession | null>(null);

  const raw = item.rawSession || {};
  const ageClassName =
    raw.age_class?.name ||
    raw.age_class?.title ||
    raw.ageClass?.name ||
    raw.ageClass?.title ||
    raw.age_class_name ||
    raw.ageClassName ||
    (typeof raw.age_class === "string" ? raw.age_class : "") ||
    raw.squad?.age_class?.name ||
    raw.squad?.age_class?.title ||
    raw.squad?.ageClass?.name ||
    raw.squad?.ageClass?.title ||
    raw.squad?.age_class_name ||
    (typeof raw.squad?.age_class === "string" ? raw.squad?.age_class : "") ||
    raw.batch?.age_class?.name ||
    raw.batch?.age_class?.title ||
    raw.batch?.ageClass?.name ||
    item.ku ||
    "SSB";

  const canReschedule = raw.can_reschedule !== false && item.status !== "completed" && item.status !== "cancelled";
  const canCancel = raw.can_cancel !== false && item.status !== "completed" && item.status !== "cancelled";
  const canOpen = raw.can_open !== false && raw.can_start !== false && item.status === "scheduled" && !raw.attendance_opened_at;
  const canComplete = raw.can_complete !== false && (item.status === "opened" || Boolean(raw.attendance_opened_at && !raw.attendance_closed_at));
  const hasCoachAttended = Boolean(item.hasCoachAttended || raw.coach_attendance || raw.is_coach_attended || raw.coach_checked_in || raw.has_coach_attendance);

  return (
    <div
      className={`bg-white border p-5 rounded-3xl transition-all ${
        item.status === "cancelled"
          ? "border-rose-200 bg-gradient-to-br from-white via-white to-rose-50/25 shadow-xs"
          : isSelected || item.isToday
          ? "border-sky-500 shadow-sm bg-gradient-to-br from-white via-white to-sky-50/20"
          : "border-slate-100 hover:border-slate-200 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
      }`}
    >
      <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2.5">
        <div className="flex items-center space-x-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              item.status === "cancelled"
                ? "bg-rose-500 ring-2 ring-rose-200"
                : item.status === "opened"
                ? "bg-amber-500 ring-2 ring-amber-200 animate-pulse"
                : item.status === "completed"
                ? "bg-emerald-500 ring-2 ring-emerald-200"
                : "bg-sky-500 ring-2 ring-sky-200"
            }`}
          />
          <span className="text-sm font-semibold text-slate-800">
            {item.dayName}, {item.fullDate}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <span
            className={`font-semibold text-[10px] px-2 py-0.5 rounded-full border ${
              item.status === "cancelled"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : item.status === "opened"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : item.status === "completed"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-sky-50 text-sky-700 border-sky-200"
            }`}
          >
            {sessionStatusLabel(item.status, t)}
          </span>
          {item.isToday && (
            <span className="bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-slate-200">
              {t("student_schedule_today")}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 text-xs text-slate-600 font-medium">
        <div className="flex items-center">
          <Clock className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
          <span>{item.time}</span>
        </div>

        <div className="flex items-center">
          <MapPin className="w-4 h-4 text-rose-500 mr-2 flex-shrink-0" />
          <span>{item.location}</span>
        </div>

        <div className="flex items-center text-slate-700 font-semibold pt-1">
          <User className="w-4 h-4 text-amber-500 mr-2 flex-shrink-0" />
          <span>
            {t("student_schedule_coach_label")}:{" "}
            <strong className="text-slate-900">{item.coach || "Pelatih SSB"}</strong>
          </span>
        </div>

        {hasMateri ? (
          <button
            type="button"
            onClick={() => onOpenMateri(item)}
            className="flex items-center w-full text-left text-slate-700 font-semibold pt-1 rounded-xl hover:bg-sky-50/80 active:scale-[0.99] transition-all cursor-pointer -mx-1 px-1 py-1 group"
            aria-label={t("student_schedule_materi_open")}
          >
            <BookOpen className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
            <span className="flex-1 min-w-0">
              {t("student_schedule_materi_label")}:{" "}
              <strong className="text-sky-700 underline decoration-sky-300 underline-offset-2">
                {item.materi}
              </strong>
            </span>
            <ChevronRight className="w-4 h-4 text-sky-500 flex-shrink-0 ml-1 group-hover:translate-x-0.5 transition-transform" />
          </button>
        ) : (
          <div className="flex items-center text-slate-700 font-semibold pt-1">
            <BookOpen className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
            <span>
              {t("student_schedule_materi_label")}: <strong className="text-slate-900">{item.materi}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Bottom Skuad Tag */}
      <div className="pt-3 mt-3 border-t border-slate-50 flex items-center">
        <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
          <Users className="w-3.5 h-3.5 text-slate-500" />
          {item.ku || ageClassName}
        </span>
      </div>

      <div className="pt-3 mt-3 border-t border-slate-100 space-y-2.5">
        {item.status === "cancelled" && (
          <div className="flex items-center justify-center">
            <span className="inline-flex items-center space-x-1.5 text-xs font-semibold text-rose-600 bg-rose-50/80 px-3 py-2 rounded-xl border border-rose-200/70 select-none w-full justify-center">
              <XCircle className="w-4 h-4 text-rose-500" />
              <span>Sesi Dibatalkan</span>
            </span>
          </div>
        )}

        {/* Action Buttons Grid (Ukuran Tombol Seragam) */}
        {item.status === "completed" ? (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => {
                if (onViewAttendance) {
                  onViewAttendance(item);
                } else if (handleOpenSession) {
                  handleOpenSession(item);
                }
              }}
              className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 py-2.5 px-4 rounded-xl border border-emerald-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Lihat Presensi Siswa</span>
            </button>
          </div>
        ) : item.status === "opened" ? (
          <div className="space-y-2 pt-0.5">
            {/* Baris 1: Aksi Utama Sesi Berjalan */}
            <div className="grid grid-cols-2 gap-2">
              {onShowQr && (
                <button
                  type="button"
                  onClick={() => onShowQr(item)}
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 py-2.5 px-3 rounded-xl border border-sky-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                  title="Buka QR Presensi Siswa"
                >
                  <QrCode className="w-4 h-4 text-sky-600" />
                  <span>QR Code</span>
                </button>
              )}
              {canComplete && (
                <button
                  type="button"
                  onClick={() => {
                    if (onCompleteSession) {
                      onCompleteSession(item);
                    } else if (handleOpenSession) {
                      handleOpenSession(item);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 py-2.5 px-3 rounded-xl border border-emerald-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                  title="Selesaikan dan Tutup Sesi Latihan"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Selesaikan Sesi</span>
                </button>
              )}
            </div>

            {/* Baris 2: Manajemen Jadwal Sesi (Ukuran Seragam) */}
            {(canReschedule || canCancel) && (
              <div className="grid grid-cols-2 gap-2">
                {onReschedule && canReschedule && (
                  <button
                    type="button"
                    onClick={() => onReschedule(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 py-2.5 px-3 rounded-xl border border-amber-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Reschedule Sesi Latihan"
                  >
                    <CalendarClock className="w-4 h-4 text-amber-600" />
                    <span>Reschedule</span>
                  </button>
                )}
                {onCancel && canCancel && (
                  <button
                    type="button"
                    onClick={() => onCancel(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 py-2.5 px-3 rounded-xl border border-rose-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Batalkan Sesi Latihan"
                  >
                    <XCircle className="w-4 h-4 text-rose-500" />
                    <span>Batalkan Sesi</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : item.status === "scheduled" ? (
          <div className="space-y-2 pt-0.5">
            {/* Baris 1: Aksi Utama Sesi Terjadwal */}
            <div className="grid grid-cols-2 gap-2">
              {hasCoachAttended ? (
                <span
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 py-2.5 px-3 rounded-xl border border-emerald-200 shadow-2xs select-none"
                  title="Pelatih sudah melakukan absensi masuk"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Sudah Absen</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push(`/pelatih/absen-masuk?sessionId=${item.id}`)}
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 py-2.5 px-3 rounded-xl border border-sky-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                  title="Absensi Selfie Pelatih"
                >
                  <Camera className="w-4 h-4 text-sky-600" />
                  <span>Absen Masuk</span>
                </button>
              )}

              {canOpen && handleOpenSession ? (
                <button
                  type="button"
                  onClick={() => handleOpenSession(item)}
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 py-2.5 px-3 rounded-xl border border-emerald-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                  title="Buka Absensi Sesi Latihan"
                >
                  <PlayCircle className="w-4 h-4 text-emerald-600" />
                  <span>Buka Absensi</span>
                </button>
              ) : (
                <div />
              )}
            </div>

            {/* Baris 2: Manajemen Jadwal Sesi (Ukuran Seragam) */}
            {(canReschedule || canCancel) && (
              <div className="grid grid-cols-2 gap-2">
                {onReschedule && canReschedule && (
                  <button
                    type="button"
                    onClick={() => onReschedule(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 py-2.5 px-3 rounded-xl border border-amber-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Reschedule Sesi Latihan"
                  >
                    <CalendarClock className="w-4 h-4 text-amber-600" />
                    <span>Reschedule</span>
                  </button>
                )}
                {onCancel && canCancel && (
                  <button
                    type="button"
                    onClick={() => onCancel(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 py-2.5 px-3 rounded-xl border border-rose-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Batalkan Sesi Latihan"
                  >
                    <XCircle className="w-4 h-4 text-rose-500" />
                    <span>Batalkan Sesi</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// =========================================================
// MAIN PAGE COMPONENT
// =========================================================
export default function TeacherSchedulePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const userName = user?.name && user.name !== "Coach SSB" ? user.name : "";

  // HANYA true jika aktif sebagai Staff/Employee. Jika Pelatih (coach), isStaff PASTI FALSE!
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const { data: apiSquads } = useCoachSquads({ enabled: !isStaff });
  const { data: coachProfile } = useCoachProfile({ enabled: !isStaff });

  const isAdmin = isStaff;
  const [selectedSquadId, setSelectedSquadId] = useState<string>("");
  const [selectedAgeClassId, setSelectedAgeClassId] = useState<string | number | undefined>(undefined);
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [kuFilter, setKuFilter] = useState<string>("ALL");
  const [modalSearch, setModalSearch] = useState("");

  // Filter employee hanya diambil untuk actor employee. Coach memakai
  // useCoachSquads dan useCoachSchedules sebagai sumber filter yang valid.
  const { data: rawSessionFilters, isLoading: isFiltersLoading } = useEmployeeSessionFilters(
    undefined,
    { enabled: isStaff }
  );
  const { data: employeeSquads = [] } = useEmployeeSquads(undefined, { enabled: isStaff });

  // Map ID kelompok usia ke nama terformat (misal: "01a0785e-..." -> "U 13")
  const ageClassMap = useMemo(() => {
    const map = new Map<string, string>();
    const apiClasses =
      rawSessionFilters?.age_classes ||
      rawSessionFilters?.data?.age_classes ||
      rawSessionFilters?.age_groups ||
      rawSessionFilters?.data?.age_groups ||
      rawSessionFilters?.classes ||
      rawSessionFilters?.data?.classes;

    if (Array.isArray(apiClasses)) {
      apiClasses.forEach((ac: any) => {
        const rawName =
          ac?.name || ac?.title || ac?.code || (ac?.age ? `U ${ac.age}` : "");
        if (ac?.id && rawName) {
          const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
          map.set(String(ac.id), formatted);
        }
      });
    }
    return map;
  }, [rawSessionFilters]);

  // 1. Opsi Kelompok Usia Dinamis (Pills) MURNI dari data API (tanpa opsi statis)
  const dynamicKuOptions = useMemo(() => {
    const list: { id?: string | number; label: string; value: string }[] = [
      { label: "Semua", value: "ALL", id: undefined },
    ];
    const seen = new Set<string>();

    // 1. Ambil dari age_classes jika ada (dari API filter pegawai)
    const apiClasses =
      rawSessionFilters?.age_classes ||
      rawSessionFilters?.data?.age_classes ||
      rawSessionFilters?.age_groups ||
      rawSessionFilters?.data?.age_groups ||
      rawSessionFilters?.classes ||
      rawSessionFilters?.data?.classes;

    if (Array.isArray(apiClasses) && apiClasses.length > 0) {
      apiClasses.forEach((ac: any) => {
        const rawName =
          ac?.name || ac?.title || ac?.code || (ac?.age ? `U ${ac.age}` : `ID-${ac?.id}`);
        const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
        if (!seen.has(formatted)) {
          seen.add(formatted);
          list.push({
            id: ac?.id,
            label: formatted || String(rawName),
            value: formatted || String(rawName),
          });
        }
      });
      return list;
    }

    // 2. Ambil dari daftar skuad API (untuk pelatih maupun staf jika age_classes terpisah tidak ada)
    const squadsSource = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : apiSquads;

    if (Array.isArray(squadsSource) && squadsSource.length > 0) {
      squadsSource.forEach((sq: any) => {
        const sqAgeClassId = sq?.age_class_id || sq?.age_class?.id;
        const mappedFromId = sqAgeClassId ? ageClassMap.get(String(sqAgeClassId)) : undefined;
        const rawKu =
          mappedFromId ||
          sq?.age_class?.name ||
          sq?.age_class?.code ||
          sq?.age_class_name ||
          (typeof sq?.age_class === "string" ? sq.age_class : null) ||
          sq?.age_group ||
          sq?.age_category ||
          sq?.ku;

        if (rawKu) {
          const formatted = formatKelompokUsia(String(rawKu)).replace(/^U-?/i, "U ");
          if (!seen.has(formatted)) {
            seen.add(formatted);
            list.push({
              id: sqAgeClassId,
              label: formatted,
              value: formatted,
            });
          }
        }
      });
      return list;
    }

    return list;
  }, [isStaff, employeeSquads, rawSessionFilters, apiSquads, ageClassMap]);

  // 2. Daftar Skuad / Tim Dinamis MURNI dari respons API backend
  const availableSquads: SquadItem[] = useMemo(() => {
    const rawList = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : apiSquads;

    if (Array.isArray(rawList) && rawList.length > 0) {
      return rawList.map((sq: any, idx: number) => {
        const sqAgeClassId = String(sq?.age_class_id || sq?.age_class?.id || "").trim();

        // 1. Cari dari ageClassMap berdasarkan age_class_id
        let cleanKu = sqAgeClassId ? ageClassMap.get(sqAgeClassId) : undefined;

        // 2. Jika tidak ada di map, periksa field langsung pada skuad
        if (!cleanKu) {
          const rawKu =
            sq?.age_class?.name ||
            sq?.age_class?.code ||
            sq?.age_class_name ||
            (typeof sq?.age_class === "string" ? sq.age_class : null) ||
            sq?.age_group ||
            sq?.age_category ||
            sq?.ku;
          if (rawKu) {
            cleanKu = formatKelompokUsia(String(rawKu)).replace(/^U-?/i, "U ");
          }
        }

        // 3. Coba deteksi dari nama skuad (contoh: "Tim U-13 Utama", "U13 Garuda")
        if (!cleanKu && sq?.name) {
          const match = String(sq.name).match(/U[- ]?(\d+)/i);
          if (match) {
            cleanKu = `U ${match[1]}`;
          }
        }

        const teamName = sq?.name || sq?.team_name || (cleanKu ? `${cleanKu} (Tim ${idx + 1})` : `Tim ${idx + 1}`);
        const coachName =
          sq?.coach?.full_name ||
          sq?.coach?.name ||
          sq?.coach_name ||
          sq?.head_coach ||
          sq?.instructor ||
          "";

        const scheduleStr =
          sq?.schedule ||
          sq?.training_schedule ||
          sq?.days_schedule ||
          "";

        return {
          id: String(sq.id || `sq-${idx}`),
          ku: cleanKu || "",
          ageClassId: sqAgeClassId || undefined,
          age_class_id: sqAgeClassId || undefined,
          teamName,
          shortName: sq?.short_name || teamName,
          name: sq?.name || teamName,
          ageCategory:
            sq?.age_category ||
            sq?.age_class?.description ||
            sq?.description ||
            (cleanKu ? `Kelompok Usia ${cleanKu}` : ""),
          schedule: scheduleStr,
          field: sq?.field || sq?.location || "",
          headCoach: coachName,
          students: Array.isArray(sq?.students) ? sq.students : [],
        };
      });
    }

    return [];
  }, [isStaff, rawSessionFilters, apiSquads, ageClassMap]);

  // Map ID pelatih (coach_profile_id / coach_id / user_id) ke nama pelatih yang valid dari API filters, squads, dll
  const coachMap = useMemo(() => {
    const map = new Map<string, string>();

    // 1. Dari data profil coach pelatih saat ini
    const activeCoachProfile = coachProfile as any;
    if (activeCoachProfile?.id) {
      const pName = activeCoachProfile.full_name || activeCoachProfile.name;
      if (pName && !isUuid(pName)) {
        map.set(String(activeCoachProfile.id), pName);
      }
    }
    if (activeCoachProfile?.coach_profile_id) {
      const pName = activeCoachProfile.full_name || activeCoachProfile.name;
      if (pName && !isUuid(pName)) {
        map.set(String(activeCoachProfile.coach_profile_id), pName);
      }
    }

    // 2. Dari rawSessionFilters (jika backend mengembalikan daftar coaches / coach_profiles / employees)
    const filterCoaches =
      rawSessionFilters?.coaches ||
      rawSessionFilters?.data?.coaches ||
      rawSessionFilters?.coach_profiles ||
      rawSessionFilters?.data?.coach_profiles ||
      rawSessionFilters?.coaches_list ||
      rawSessionFilters?.data?.coaches_list ||
      rawSessionFilters?.employees ||
      rawSessionFilters?.data?.employees;

    if (Array.isArray(filterCoaches)) {
      filterCoaches.forEach((c: any) => {
        const cName =
          c?.full_name ||
          c?.name ||
          c?.coach_name ||
          c?.employee?.full_name ||
          c?.employee?.name ||
          c?.user?.name;
        if (cName && typeof cName === "string" && !isUuid(cName)) {
          if (c.id) map.set(String(c.id), cName.trim());
          if (c.coach_profile_id) map.set(String(c.coach_profile_id), cName.trim());
          if (c.coach_id) map.set(String(c.coach_id), cName.trim());
          if (c.user_id) map.set(String(c.user_id), cName.trim());
        }
      });
    }

    // 3. Dari availableSquads & apiSquads (skuad yang memiliki pelatih)
    const allSquadsList = [...(availableSquads || []), ...(apiSquads || [])];
    allSquadsList.forEach((sq: any) => {
      const sqCoachName =
        sq?.head_coach ||
        sq?.coach_name ||
        sq?.coach?.name ||
        sq?.coach?.full_name ||
        sq?.coach_profile?.name ||
        sq?.coach_profile?.full_name;
      if (sqCoachName && typeof sqCoachName === "string" && !isUuid(sqCoachName)) {
        if (sq.coach_profile_id) map.set(String(sq.coach_profile_id), sqCoachName.trim());
        if (sq.coach_id) map.set(String(sq.coach_id), sqCoachName.trim());
      }
    });

    return map;
  }, [coachProfile, rawSessionFilters, availableSquads, apiSquads]);

  // Sinkronisasi otomatis skuad pertama saat data filter dimuat
  useEffect(() => {
    if (availableSquads.length > 0 && !selectedSquadId) {
      const first = availableSquads[0];
      setSelectedSquadId(first.id);
      if (first.ageClassId) {
        setSelectedAgeClassId(first.ageClassId);
      }
    }
  }, [availableSquads, selectedSquadId]);

  const currentSquad: SquadItem | null = useMemo(() => {
    if (availableSquads.length === 0) return null;
    return (
      availableSquads.find((sq) => sq.id === selectedSquadId) ||
      availableSquads[0]
    );
  }, [availableSquads, selectedSquadId]);

  const modalFilteredSquads = useMemo(() => {
    return availableSquads.filter((sq) => {
      // 1. Cocokkan KU: bisa lewat selectedAgeClassId atau string kuFilter
      const matchAgeClassId = Boolean(
        selectedAgeClassId &&
        sq.ageClassId &&
        String(sq.ageClassId) === String(selectedAgeClassId)
      );

      const normSqKu = (sq.ku || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const normFilter = (kuFilter || "").toLowerCase().replace(/[^a-z0-9]/g, "");

      const matchKuName =
        kuFilter === "ALL" ||
        !kuFilter ||
        normSqKu === normFilter ||
        (sq.teamName && sq.teamName.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter)) ||
        (sq.name && sq.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter));

      const matchKu = kuFilter === "ALL" ? true : (matchAgeClassId || matchKuName);

      const matchSearch =
        modalSearch === "" ||
        sq.name.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.shortName.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.teamName.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.ku.toLowerCase().includes(modalSearch.toLowerCase()) ||
        sq.headCoach.toLowerCase().includes(modalSearch.toLowerCase());
      return matchKu && matchSearch;
    });
  }, [availableSquads, kuFilter, selectedAgeClassId, modalSearch]);

  const [rescheduleTargetSession, setRescheduleTargetSession] = useState<TrainingSession | null>(null);
  const [cancelTargetSession, setCancelTargetSession] = useState<TrainingSession | null>(null);

  const [filterScope, setFilterScope] = useState<FilterScope>("weekly");
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [selectedMateriSession, setSelectedMateriSession] = useState<TrainingSession | null>(null);

  const { data: materialDetail, isLoading: isMaterialLoading } = useSessionMaterial(
    selectedMateriSession?.id,
    { title: selectedMateriSession?.materi }
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const todayIso = useMemo(() => formatToIsoDate(new Date()), []);
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });

  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // Auto-focus tanggal dari query parameter (?date=YYYY-MM-DD) dan buka create modal jika ?action=create
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get("date");
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      const parts = dateParam.split("-").map(Number);
      const parsedDate = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(parsedDate.getTime())) {
        setSelectedDay(dateParam);
        setCurrentWeekMonday(getMondayOfWeek(parsedDate));
        const mDate = new Date(parsedDate);
        mDate.setDate(1);
        setCurrentMonthDate(mDate);
      }
    }
  }, []);

  // Query params dinamis untuk endpoint backend {{baseUrl}}{{apiBasePath}}/pwa/employee/sessions?age_class_id={{ageClassId}}&squad_id={{squadId}}
  const apiQueryParams = useMemo(() => {
    const empParams: Record<string, any> = {};

    let resolvedAgeClassId: string | number | undefined = selectedAgeClassId;
    if (!resolvedAgeClassId && kuFilter && kuFilter !== "ALL") {
      const matchedKuOpt = dynamicKuOptions.find(
        (opt) =>
          opt.value.toLowerCase() === kuFilter.toLowerCase() ||
          opt.label.toLowerCase() === kuFilter.toLowerCase()
      );
      if (matchedKuOpt?.id) {
        resolvedAgeClassId = matchedKuOpt.id;
      }
    }

    let resolvedSquadId: string | number | undefined = undefined;
    if (selectedSquadId && selectedSquadId !== "ALL" && selectedSquadId !== "u12-utama") {
      const found = availableSquads.find((s) => String(s.id) === String(selectedSquadId));
      if (found && (isUuid(found.id) || !isNaN(Number(found.id)))) {
        resolvedSquadId = found.id;
        if (!resolvedAgeClassId && found.ageClassId) {
          resolvedAgeClassId = found.ageClassId;
        }
      } else if (isUuid(selectedSquadId) || !isNaN(Number(selectedSquadId))) {
        resolvedSquadId = selectedSquadId;
      }
    }

    if (resolvedAgeClassId && (isUuid(String(resolvedAgeClassId)) || !isNaN(Number(resolvedAgeClassId)))) {
      empParams.age_class_id = resolvedAgeClassId;
    }
    if (resolvedSquadId && (isUuid(String(resolvedSquadId)) || !isNaN(Number(resolvedSquadId)))) {
      empParams.squad_id = resolvedSquadId;
    }

    if (filterScope === "weekly") {
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      empParams.date_from = formatToIsoDate(currentWeekMonday);
      empParams.date_to = formatToIsoDate(endOfWeek);
    } else if (filterScope === "monthly") {
      const y = currentMonthDate.getFullYear();
      const m = currentMonthDate.getMonth();
      const firstDay = new Date(y, m, 1);
      const lastDay = new Date(y, m + 1, 0);
      empParams.date_from = formatToIsoDate(firstDay);
      empParams.date_to = formatToIsoDate(lastDay);
      empParams.month = m + 1;
      empParams.year = y;
    }

    return empParams;
  }, [
    kuFilter,
    selectedAgeClassId,
    selectedSquadId,
    dynamicKuOptions,
    availableSquads,
    filterScope,
    currentWeekMonday,
    currentMonthDate,
  ]);

  // Fetch coach schedules from API (/pwa/coach/sessions)
  const { data: apiSchedulesData, isLoading: isSchedulesLoading } = useCoachSchedules(apiQueryParams);
  const { data: employeeSessionsData } = useEmployeeSessions(apiQueryParams, { enabled: isStaff });

  // Unpack array sesi jika API membungkus data dalam struktur bersarang
  const rawSessionsList = useMemo(() => {
    const sources = [apiSchedulesData, employeeSessionsData, rawSessionFilters];

    for (const src of sources) {
      if (!src) continue;
      if (Array.isArray(src) && src.length > 0) return src;
      const obj = src as any;
      if (Array.isArray(obj.sessions) && obj.sessions.length > 0) return obj.sessions;
      if (Array.isArray(obj.schedules) && obj.schedules.length > 0) return obj.schedules;
      if (Array.isArray(obj.data) && obj.data.length > 0) return obj.data;
      if (Array.isArray(obj.items) && obj.items.length > 0) return obj.items;
      if (obj.data && typeof obj.data === "object") {
        if (Array.isArray(obj.data.sessions) && obj.data.sessions.length > 0) return obj.data.sessions;
        if (Array.isArray(obj.data.schedules) && obj.data.schedules.length > 0) return obj.data.schedules;
        if (Array.isArray(obj.data.data) && obj.data.data.length > 0) return obj.data.data;
        if (Array.isArray(obj.data.items) && obj.data.items.length > 0) return obj.data.items;
      }
    }

    for (const src of sources) {
      if (!src) continue;
      if (Array.isArray(src)) return src;
      const obj = src as any;
      if (Array.isArray(obj.sessions)) return obj.sessions;
      if (Array.isArray(obj.schedules)) return obj.schedules;
      if (Array.isArray(obj.data)) return obj.data;
      if (Array.isArray(obj.items)) return obj.items;
    }
    return [];
  }, [apiSchedulesData, employeeSessionsData, rawSessionFilters]);

  // Informasi skuad binaan pelatih dinamis dari API / profil / sesi aktif
  const coachSquadInfo = useMemo(() => {
    const coachName =
      coachProfile?.full_name ||
      coachProfile?.name ||
      user?.name ||
      "Pelatih SSB";

    const cleanKu = (val: any) => {
      if (!val || typeof val !== "string") return "";
      const formatted = formatKelompokUsia(val);
      if (!formatted) return "";
      return formatted.replace(/^U-?/i, "U ");
    };

    // 1. Cek jika ada skuad resmi dari API (GET /api/v1/pwa/coach/squads)
    if (Array.isArray(apiSquads) && apiSquads.length > 0) {
      const first = apiSquads[0];
      const rawKu =
        cleanKu(first.ku) ||
        cleanKu(first.age_group) ||
        cleanKu(first.age_category) ||
        cleanKu(first.kelompok_usia) ||
        cleanKu(coachProfile?.kelompok_usia) ||
        "";
      const teamName = first.team_name || first.teamName || first.name || "";
      
      let title = teamName;
      if (rawKu && teamName) {
        title =
          teamName.toLowerCase().includes(rawKu.toLowerCase().replace(/\s+/g, "")) ||
          teamName.toLowerCase().includes(rawKu.toLowerCase())
            ? teamName
            : `${rawKu} (${teamName})`;
      } else if (teamName) {
        title = teamName;
      } else if (rawKu) {
        title = `Kelas ${rawKu}`;
      } else {
        title = "Skuad Binaan";
      }

      return {
        ku: rawKu,
        teamName,
        title,
        coachName,
      };
    }

    // 2. Cek dari sesi pertama yang tersedia pada jadwal
    if (rawSessionsList && rawSessionsList.length > 0) {
      const firstSch = rawSessionsList[0];
      const targetSquadId = firstSch.squad_id ?? firstSch.squad?.id ?? firstSch.batch_id;
      const resolved = resolveSquadNameFromId(
        targetSquadId,
        firstSch.squad || firstSch.batch,
        "",
        apiSquads,
        firstSch,
        ageClassMap
      );
      if (resolved && resolved !== "SSB Binna Banua" && !resolved.includes("U 12 (Tim Utama)")) {
        return {
          ku: "",
          teamName: resolved,
          title: resolved,
          coachName,
        };
      }
    }

    // 3. Cek dari profil pelatih (squads atau kelompok_usia)
    if (coachProfile?.squads && Array.isArray(coachProfile.squads) && coachProfile.squads.length > 0) {
      const first = coachProfile.squads[0];
      const rawKu =
        cleanKu(first.ku) ||
        cleanKu(first.age_group) ||
        cleanKu(first.age_category) ||
        cleanKu(coachProfile?.kelompok_usia) ||
        "";
      const teamName = first.team_name || first.name || "";
      const title =
        rawKu && teamName
          ? `${rawKu} (${teamName})`
          : teamName || (rawKu ? `Kelas ${rawKu}` : "Skuad Binaan");

      return {
        ku: rawKu,
        teamName,
        title,
        coachName,
      };
    }

    if (coachProfile?.kelompok_usia) {
      const ku = cleanKu(String(coachProfile.kelompok_usia));
      return {
        ku,
        teamName: ku ? `Kelas ${ku}` : "Skuad Binaan",
        title: ku ? `Kelas ${ku}` : "Skuad Binaan",
        coachName,
      };
    }

    // 4. Fallback bersih tanpa data statis
    return {
      ku: "",
      teamName: "Skuad Binaan",
      title: "Skuad Binaan",
      coachName,
    };
  }, [apiSquads, rawSessionsList, coachProfile, user]);

  // State QR Bottom Sheet & Override Status Lokal
  const [activeQrSession, setActiveQrSession] = useState<TrainingSession | null>(null);
  const [sessionStatusOverrides, setSessionStatusOverrides] = useState<Record<string, "scheduled" | "opened" | "completed" | "cancelled">>({});

  const openSessionMutation = useOpenCoachSession();
  const closeSessionMutation = useCloseCoachSession();

  // Handler membuka absensi sesi latihan
  const handleOpenSession = async (session: TrainingSession) => {
    const toastId = toast.loading("Membuka absensi sesi...");
    try {
      await openSessionMutation.mutateAsync(session.id);
      setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "opened" }));
      setActiveQrSession({ ...session, status: "opened" });
      toast.success("Absensi sesi dibuka! QR Code presensi siap dipindai.", { id: toastId });
    } catch (err: any) {
      setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "opened" }));
      setActiveQrSession({ ...session, status: "opened" });
      toast.error("Kendala sinkronisasi absensi ke server", {
        id: toastId,
        description: err?.message || "Absensi sesi dibuka dengan status lokal.",
        duration: 3500,
      });
    }
  };

  // Handler menyelesaikan sesi latihan
  const handleCompleteSession = async (session: TrainingSession) => {
    const toastId = toast.loading("Menyelesaikan sesi latihan...");
    try {
      await closeSessionMutation.mutateAsync(session.id);
      setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "completed" }));
      if (activeQrSession?.id === session.id) {
        setActiveQrSession(null);
      }
      toast.success("Sesi latihan berhasil diselesaikan!", { id: toastId });
    } catch (err: any) {
      setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "completed" }));
      if (activeQrSession?.id === session.id) {
        setActiveQrSession(null);
      }
      toast.error("Kendala sinkronisasi status ke server", {
        id: toastId,
        description: err?.message || "Sesi diselesaikan dengan status lokal.",
        duration: 3500,
      });
    }
  };

  const handleShowQr = (session: TrainingSession) => {
    setActiveQrSession(session);
  };
  // Normalisasi data sesi murni dari API backend (TIDAK ADA DATA STATIS / GENERATED FALLBACK)
  const allSessions: TrainingSession[] = useMemo(() => {
    if (rawSessionsList && rawSessionsList.length > 0) {
      const parsed = rawSessionsList.map((sch: any) => {
        const dateVal = sch.session_date || sch.date || sch.tanggal;
        let schDate = new Date();
        if (dateVal) {
          const parsed = new Date(dateVal);
          if (!isNaN(parsed.getTime())) {
            schDate = parsed;
          }
        }

        const sessionDate = formatToIsoDate(schDate);
        const isToday = Boolean(sessionDate === todayIso);
        const time = resolveSessionTime(sch);
        const location =
          typeof sch.location === "string" && sch.location.trim()
            ? sch.location.trim()
            : sch.location?.name || sch.venue || currentSquad?.field || "Lapangan SSB";

        // Ambil KU dan Nama Skuad secara akurat dari API (Prioritas age_class.name)
        const targetSquadId = sch.squad_id ?? sch.squadId ?? sch.squad?.id ?? sch.batch_id ?? sch.batch?.id;
        const resolvedSquadObj = sch.squad || sch.batch;
        const ku = resolveSquadNameFromId(
          targetSquadId,
          resolvedSquadObj,
          currentSquad ? `${currentSquad.ku} (${currentSquad.teamName})` : "",
          availableSquads,
          sch,
          ageClassMap
        );

        // Resolusi nama pelatih pembina dari API secara akurat (coach_profile_id / coach_profile / coach / employee / squad)
        let coach = "";

        // 1. Cek objek coach_profile secara lengkap
        if (sch.coach_profile && typeof sch.coach_profile === "object") {
          const cp = sch.coach_profile;
          const name =
            cp.full_name ||
            cp.name ||
            cp.coach_name ||
            cp.nama ||
            cp.nama_lengkap ||
            cp.employee?.full_name ||
            cp.employee?.name ||
            cp.employee?.nama_lengkap ||
            cp.user?.name ||
            cp.user?.full_name;
          if (typeof name === "string" && name.trim() && !isUuid(name)) {
            coach = name.trim();
          }
        }

        // 2. Cek objek coach
        if (!coach && sch.coach && typeof sch.coach === "object") {
          const c = sch.coach;
          const name =
            c.name ||
            c.full_name ||
            c.coach_name ||
            c.nama ||
            c.user?.name ||
            c.employee?.full_name;
          if (typeof name === "string" && name.trim() && !isUuid(name)) {
            coach = name.trim();
          }
        }

        // 3. Cek string langsung pada coach jika bukan UUID
        if (!coach && typeof sch.coach === "string" && sch.coach.trim() && !isUuid(sch.coach)) {
          coach = sch.coach.trim();
        }

        // 4. Cek field nama langsung (coach_name, nama_pelatih, employee, instructor)
        if (!coach) {
          const direct =
            sch.coach_name ||
            sch.coach_full_name ||
            sch.nama_pelatih ||
            sch.pelatih ||
            sch.employee?.full_name ||
            sch.employee?.name ||
            sch.instructor?.name ||
            sch.instructor?.full_name;
          if (typeof direct === "string" && direct.trim() && !isUuid(direct)) {
            coach = direct.trim();
          }
        }

        // 5. Cek jika coach_profile_id berupa objek
        if (!coach && sch.coach_profile_id && typeof sch.coach_profile_id === "object") {
          const cpi = sch.coach_profile_id;
          const name = cpi.full_name || cpi.name || cpi.coach_name || cpi.user?.name;
          if (typeof name === "string" && name.trim() && !isUuid(name)) {
            coach = name.trim();
          }
        }

        // 6. Cek jika coach_profile_id adalah string nama (non-UUID)
        if (
          !coach &&
          typeof sch.coach_profile_id === "string" &&
          sch.coach_profile_id.trim() &&
          !isUuid(sch.coach_profile_id)
        ) {
          coach = sch.coach_profile_id.trim();
        }

        // 7. Resolusi ID (coach_profile_id / coach_id) via coachMap
        const targetCoachId = sch.coach_profile_id ?? sch.coach_id ?? sch.employee_id;
        if (!coach && targetCoachId) {
          const mappedName = coachMap.get(String(targetCoachId));
          if (mappedName && !isUuid(mappedName)) {
            coach = mappedName;
          }
        }

        // 8. Cek apakah targetCoachId sama dengan profil pelatih yang sedang login
        if (
          !coach &&
          targetCoachId &&
          coachProfile?.id &&
          String(targetCoachId) === String(coachProfile.id)
        ) {
          const pName = coachProfile.full_name || coachProfile.name || (user?.name !== "Coach SSB" ? user?.name : "");
          if (pName && !isUuid(pName)) {
            coach = pName;
          }
        }

        // 9. Cek pelatih dari skuad sesi bersangkutan
        if (!coach) {
          const matchingSquad =
            resolvedSquadObj ||
            availableSquads.find((s) => String(s.id) === String(targetSquadId));
          if (matchingSquad) {
            const sqCoach =
              matchingSquad.head_coach ||
              matchingSquad.coach_name ||
              matchingSquad.coach?.name ||
              matchingSquad.coach_profile?.name ||
              matchingSquad.coach_profile?.full_name;
            if (typeof sqCoach === "string" && sqCoach.trim() && !isUuid(sqCoach)) {
              coach = sqCoach.trim();
            }
          }
        }

        // 10. Fallback: jika tidak ada data pelatih dari API sama sekali,
        //     JANGAN gunakan nama user login — tampilkan "Belum ditentukan"
        if (!coach) {
          coach = "Belum ditentukan";
        }
        const materi =
          sch.training_focus ||
          sch.trainingFocus ||
          sch.focus ||
          sch.material_title ||
          sch.topic ||
          sch.title ||
          sch.notes ||
          sch.materi ||
          (ku ? `Materi Latihan ${ku}` : "Materi Latihan");
        const status = sessionStatusOverrides[String(sch.id)] || resolveSessionStatus(sch);

        const dayIdx = schDate.getDay();
        const monthIdx = schDate.getMonth();
        const dayName = DAY_NAMES[dayIdx];
        const fullDate = `${schDate.getDate()} ${MONTH_NAMES[monthIdx]} ${schDate.getFullYear()}`;

        const hasCoachAttended = Boolean(
          sch.coach_attendance ||
          sch.coach_attended ||
          sch.is_coach_attended ||
          sch.coach_checked_in ||
          sch.has_coach_attendance ||
          sch.coach_attendance_id ||
          sch.coach_attendance_at ||
          (Array.isArray(sch.attendances) && sch.attendances.some((a: any) => a.role === "coach" || a.type === "coach" || a.actor === "coach")) ||
          sch.coach_profile?.attendance
        );

        return {
          id: String(sch.id ?? `sess-${sessionDate}-${Math.random()}`),
          sessionDate,
          rawDate: schDate,
          dateStr: String(schDate.getDate()),
          dayName,
          fullDate,
          time,
          location,
          ku,
          squad_id: targetSquadId,
          squadId: targetSquadId,
          squad: resolvedSquadObj,
          coach,
          materi,
          periodName: sch.period?.name || sch.period_name || sch.academic_year?.name || "Periode Aktif",
          status,
          isToday,
          rawSession: sch,
          hasCoachAttended,
        };
      });

      // POST-PROCESSING: Sesi yang "Belum ditentukan" — isi dari sesi lain dalam skuad yang sama
      // Ini terjadi ketika API mengembalikan coach_profile hanya untuk sebagian sesi, bukan semua
      const squadCoachMap = new Map<string, string>();
      for (const s of parsed) {
        if (s.squad_id && s.coach && s.coach !== "Belum ditentukan") {
          squadCoachMap.set(String(s.squad_id), s.coach);
        }
      }
      return parsed.map((s: { squad_id?: string | number; coach: string }) => {
        if (s.coach === "Belum ditentukan" && s.squad_id) {
          const resolved = squadCoachMap.get(String(s.squad_id));
          if (resolved) return { ...s, coach: resolved };
        }
        return s;
      });
    }

    // Jika API belum memiliki data sesi atau kosong, kembalikan [] tanpa fake data
    return [];
  }, [
    rawSessionsList,
    currentSquad,
    availableSquads,
    sessionStatusOverrides,
    todayIso,
    isStaff,
    coachMap,
    coachProfile,
    userName,
  ]);

  // Kalender mingguan (7 hari dimulai dari Senin)
  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentWeekMonday);
      d.setDate(currentWeekMonday.getDate() + i);
      const dateIso = formatToIsoDate(d);
      const dateNum = d.getDate().toString();
      const matching = allSessions.filter((s) => s.sessionDate === dateIso);
      const isToday = dateIso === todayIso;

      let dayStatus: DayStatus = "none";
      if (matching.some((s) => s.status === "opened")) {
        dayStatus = "opened";
      } else if (matching.some((s) => s.status === "completed")) {
        dayStatus = "completed";
      } else if (matching.some((s) => s.status === "cancelled")) {
        const hasActive = matching.some((s) => s.status !== "cancelled");
        dayStatus = hasActive ? "material" : "cancelled";
      } else if (matching.length > 0) {
        dayStatus = "material";
      }

      const dayIdx = d.getDay();
      days.push({
        dateObj: d,
        dateIso,
        dateNum,
        dayShort: DAY_SHORT_NAMES[dayIdx],
        dayFull: DAY_NAMES[dayIdx],
        dayStatus,
        isToday,
      });
    }
    return days;
  }, [currentWeekMonday, allSessions, todayIso]);

  const weekRangeTitle = useMemo(() => {
    const start = currentWeekMonday;
    const end = new Date(currentWeekMonday);
    end.setDate(currentWeekMonday.getDate() + 6);

    const sameMonth = start.getMonth() === end.getMonth();
    const sameYear = start.getFullYear() === end.getFullYear();

    if (sameMonth && sameYear) {
      return `${start.getDate()} – ${end.getDate()} ${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`;
    } else if (sameYear) {
      return `${start.getDate()} ${MONTH_SHORT_NAMES[start.getMonth()]} – ${end.getDate()} ${MONTH_SHORT_NAMES[end.getMonth()]} ${start.getFullYear()}`;
    } else {
      return `${start.getDate()} ${MONTH_SHORT_NAMES[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${MONTH_SHORT_NAMES[end.getMonth()]} ${end.getFullYear()}`;
    }
  }, [currentWeekMonday]);

  const monthTitle = useMemo(() => {
    return `${MONTH_NAMES[currentMonthDate.getMonth()]} ${currentMonthDate.getFullYear()}`;
  }, [currentMonthDate]);

  // Filter sesi sesuai mode
  const filteredSessions = useMemo(() => {
    return allSessions.filter((session) => {
      const sDate = session.sessionDate;

      if (filterScope === "weekly") {
        const startWeek = formatToIsoDate(currentWeekMonday);
        const endOfWeekDate = new Date(currentWeekMonday);
        endOfWeekDate.setDate(currentWeekMonday.getDate() + 6);
        const endWeek = formatToIsoDate(endOfWeekDate);

        if (sDate < startWeek || sDate > endWeek) return false;
        if (selectedDay) return sDate === selectedDay;
        return true;
      }

      if (filterScope === "monthly" || filterScope === "period") {
        const y = currentMonthDate.getFullYear();
        const m = currentMonthDate.getMonth();
        if (session.rawDate.getFullYear() !== y || session.rawDate.getMonth() !== m) return false;
        if (selectedDay) return sDate === selectedDay;
        return true;
      }

      return true;
    });
  }, [allSessions, filterScope, currentWeekMonday, currentMonthDate, selectedDay]);

  const handlePrevWeek = () => {
    setSelectedDay(null);
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() - 7);
    setCurrentWeekMonday(next);
  };

  const handleNextWeek = () => {
    setSelectedDay(null);
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() + 7);
    setCurrentWeekMonday(next);
  };

  const handlePrevMonth = () => {
    setSelectedDay(null);
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() - 1);
    setCurrentMonthDate(next);
  };

  const handleNextMonth = () => {
    setSelectedDay(null);
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() + 1);
    setCurrentMonthDate(next);
  };

  const currentScopeLabel = useMemo(() => {
    if (filterScope === "weekly") return "Mingguan";
    if (filterScope === "monthly") return "Bulanan";
    return "Periode";
  }, [filterScope]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      {/* HEADER UTAMA (SATU CONTAINER PUTIH UNIFIED) */}
      <div className="bg-white px-4 sm:px-5 pt-5 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between gap-2 max-w-lg mx-auto w-full">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
            <button
              onClick={() => {
                if (selectedMateriSession) {
                  setSelectedMateriSession(null);
                  return;
                }
                router.push("/pelatih/dashboard");
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight whitespace-nowrap">
                {selectedMateriSession ? t("student_schedule_detail_title") : "Jadwal Melatih"}
              </h1>
            </div>
          </div>

          {/* AKSI HEADER: DROPDOWN FILTER */}
          {!selectedMateriSession && (
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <div className="relative flex-shrink-0" ref={dropdownRef}>
                <button
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 sm:py-2 rounded-2xl bg-sky-50 hover:bg-sky-100/80 active:scale-95 text-sky-600 border border-sky-100 text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                  aria-label="Pilih Mode Filter Kalender"
                >
                  <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
                  <span className="whitespace-nowrap font-bold">{currentScopeLabel}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-sky-600 transition-transform duration-200 flex-shrink-0 ${
                      isDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-50">
                      Filter Kalender
                    </div>

                    <button
                      onClick={() => {
                        setFilterScope("weekly");
                        setSelectedDay(null);
                        setIsDropdownOpen(false);
                        toast.info("Mode kalender: Mingguan", { duration: 800 });
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                        filterScope === "weekly" ? "text-sky-600 font-bold bg-sky-50/50" : "text-slate-700 font-medium"
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Calendar className="w-4 h-4 text-sky-500" />
                        <div>
                          <span>Mingguan</span>
                          <span className="block text-[10px] text-slate-400 font-normal">Per rentang 7 hari</span>
                        </div>
                      </div>
                      {filterScope === "weekly" && <Check className="w-4 h-4 text-sky-600" />}
                    </button>

                    <button
                      onClick={() => {
                        setFilterScope("monthly");
                        setSelectedDay(null);
                        setIsDropdownOpen(false);
                        toast.info("Mode kalender: Bulanan", { duration: 800 });
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                        filterScope === "monthly" ? "text-sky-600 font-bold bg-sky-50/50" : "text-slate-700 font-medium"
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <CalendarDays className="w-4 h-4 text-sky-500" />
                        <div>
                          <span>Bulanan</span>
                          <span className="block text-[10px] text-slate-400 font-normal">Sesi dalam satu bulan</span>
                        </div>
                      </div>
                      {filterScope === "monthly" && <Check className="w-4 h-4 text-sky-600" />}
                    </button>

                    <button
                      onClick={() => {
                        setFilterScope("period");
                        setSelectedDay(null);
                        setIsDropdownOpen(false);
                        toast.info("Mode kalender: Periode Aktif", { duration: 800 });
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                        filterScope === "period" ? "text-emerald-600 font-bold bg-emerald-50/50" : "text-slate-700 font-medium"
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Trophy className="w-4 h-4 text-emerald-500" />
                        <div>
                          <span>Per Periode</span>
                          <span className="block text-[10px] text-slate-400 font-normal">Semester & musim aktif</span>
                        </div>
                      </div>
                      {filterScope === "period" && <Check className="w-4 h-4 text-emerald-600" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* SQUAD SELECTOR & KALENDER (DALAM SATU CONTAINER HEADER PUTIH) */}
        {!selectedMateriSession && (
          <div className="mt-3.5 space-y-3 max-w-lg mx-auto w-full animate-in fade-in duration-200">
            {/* SQUAD SELECTOR CARD (COACH & STAFF) */}
            {isStaff ? (
              <button
                type="button"
                onClick={() => setIsSquadModalOpen(true)}
                className="w-full text-left bg-gradient-to-r from-blue-50/90 via-white to-blue-50/60 hover:from-blue-100/80 hover:to-white border border-blue-200 hover:border-blue-300 rounded-2xl p-3 transition-all shadow-xs hover:shadow-md cursor-pointer group flex items-center justify-between gap-3"
              >
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0D47A1] to-blue-600 text-white flex flex-col items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                    <Users className="w-4 h-4" />
                    <span className="text-[8px] font-black tracking-wider uppercase opacity-90 -mt-0.5">
                      {currentSquad?.ku || "ALL"}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-1.5 mb-1 flex-wrap gap-y-1">
                      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-blue-100/80 border border-blue-200 text-[10px] font-bold text-[#0D47A1] whitespace-nowrap shrink-0">
                        <Sparkles className="w-3 h-3 text-blue-600 shrink-0" />
                        <span>Akses Staff</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium truncate">
                        • Ketuk untuk ganti skuad
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight truncate">
                      {currentSquad ? (
                        <>
                          <span className="font-extrabold text-slate-900">{currentSquad.ku}</span>
                          {currentSquad.teamName && (
                            <span className="text-[#0D47A1] font-semibold ml-1">
                              ({currentSquad.teamName})
                            </span>
                          )}
                        </>
                      ) : (
                        <span>Semua Skuad / Tim</span>
                      )}
                    </h3>
                    {currentSquad?.students && currentSquad.students.length > 0 && (
                      <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                        {currentSquad.students.length} Siswa Terdaftar
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white group-hover:bg-[#0D47A1] text-[#0D47A1] group-hover:text-white border border-blue-200 group-hover:border-[#0D47A1] text-[11px] font-bold transition-all shrink-0 shadow-2xs">
                  <span>Ganti</span>
                  <ChevronDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
                </div>
              </button>
            ) : (
              <div className="w-full bg-slate-50/80 border border-slate-200/90 rounded-2xl p-2.5 sm:p-3 shadow-2xs flex items-center justify-between gap-3">
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-900 to-slate-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Trophy className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-1.5 mb-0.5">
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-200/70 border border-slate-300 text-[9px] font-extrabold text-slate-700 flex items-center space-x-1">
                        <ShieldCheck className="w-2.5 h-2.5 text-slate-600" />
                        <span>Skuad Binaan Anda</span>
                      </span>
                    </div>
                    {isSchedulesLoading && !coachSquadInfo.title ? (
                      <div className="h-4 w-32 bg-slate-200 animate-pulse rounded my-0.5" />
                    ) : (
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight truncate">
                        {coachSquadInfo.title}
                      </h3>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[10px] font-bold text-slate-600 shrink-0 shadow-2xs">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>Pelatih Skuad</span>
                </div>
              </div>
            )}

            {/* KALENDER STRIP MINGGUAN / BULANAN */}
            {filterScope === "weekly" && (
              <div className="bg-slate-50/80 border border-slate-100 rounded-3xl p-4 shadow-xs">
                <div className="flex items-center justify-between mb-3 px-1">
                  <button
                    type="button"
                    onClick={handlePrevWeek}
                    className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0"
                    aria-label="Minggu Sebelumnya"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight text-center select-none">
                    {weekRangeTitle}
                  </h2>

                  <button
                    type="button"
                    onClick={handleNextWeek}
                    className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0"
                    aria-label="Minggu Berikutnya"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {weekDays.map((item) => {
                    const isSelected = selectedDay === item.dateIso;
                    return (
                      <button
                        key={item.dateIso}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedDay(null);
                            toast.info("Menampilkan semua sesi minggu ini", { duration: 1000 });
                          } else {
                            setSelectedDay(item.dateIso);
                            toast.info(`Memilih ${item.dayFull}, ${item.dateNum} ${MONTH_SHORT_NAMES[item.dateObj.getMonth()]}`, {
                              duration: 1000,
                            });
                          }
                        }}
                        className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition-all cursor-pointer select-none ${
                          isSelected
                            ? "bg-slate-950 text-white shadow-md scale-[1.03]"
                            : "hover:bg-slate-200/50"
                        }`}
                      >
                        <span
                          className={`text-[11px] font-semibold mb-1 transition-colors ${
                            isSelected ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {item.dayShort}
                        </span>
                        <span className={`text-sm sm:text-base font-extrabold leading-none ${
                          isSelected ? "text-white" : "text-slate-800"
                        }`}>
                          {item.dateNum}
                        </span>

                        <span
                          className={`w-1.5 h-1.5 rounded-full mt-2 transition-all shrink-0 ${
                            item.dayStatus === "material"
                              ? "bg-[#2563EB]"
                              : item.dayStatus === "opened"
                              ? "bg-[#F59E0B]"
                              : item.dayStatus === "completed"
                              ? "bg-[#10B981]"
                              : item.dayStatus === "cancelled"
                              ? "bg-[#EF4444]"
                              : isSelected
                              ? "bg-slate-400"
                              : "bg-slate-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <StatusLegend />
              </div>
            )}

            {filterScope === "monthly" && (
              <MonthCalendarView
                currentMonthDate={currentMonthDate}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                selectedDay={selectedDay}
                onSelectDay={(iso, dayNum) => {
                  setSelectedDay(iso);
                  if (iso) {
                    toast.info(`Memilih tanggal ${dayNum} ${monthTitle}`, { duration: 1000 });
                  }
                }}
                allSessions={allSessions}
                monthTitle={monthTitle}
              />
            )}

            {filterScope === "period" && (
              <MonthCalendarView
                currentMonthDate={currentMonthDate}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                selectedDay={selectedDay}
                onSelectDay={(iso, dayNum) => {
                  setSelectedDay(iso);
                  if (iso) {
                    toast.info(`Memilih tanggal ${dayNum} ${monthTitle}`, { duration: 1000 });
                  }
                }}
                allSessions={allSessions}
                monthTitle={monthTitle}
                headerBanner={
                  <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-4 flex items-center justify-between mb-2 shadow-xs">
                    <div className="space-y-0.5">
                      <span className="text-[10px] uppercase font-bold text-emerald-200 tracking-wider">
                        Periode Pelatihan Aktif
                      </span>
                      <h2 className="text-sm font-extrabold tracking-tight">
                        {allSessions[0]?.periodName || "Periode Pelatihan Aktif"}
                      </h2>
                    </div>
                    <div className="bg-emerald-500/30 text-white border border-emerald-400/40 text-[11px] font-bold px-2.5 py-1 rounded-full">
                      Aktif
                    </div>
                  </div>
                }
              />
            )}
          </div>
        )}
      </div>

      {/* BODY KONTEN */}
      {selectedMateriSession ? (
        <MateriDetailView
          session={{
            id: selectedMateriSession.id,
            materi: selectedMateriSession.materi,
            dayName: selectedMateriSession.dayName,
            fullDate: selectedMateriSession.fullDate,
            time: selectedMateriSession.time,
            location: selectedMateriSession.location,
            coach: selectedMateriSession.coach,
            ku: selectedMateriSession.ku,
          }}
          material={materialDetail}
          isLoading={isMaterialLoading}
        />
      ) : (
        <div className="p-5 max-w-lg mx-auto w-full space-y-4">
          {isSchedulesLoading ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center space-y-3 shadow-xs animate-pulse">
              <div className="w-12 h-12 bg-slate-100 rounded-full mx-auto" />
              <div className="h-4 w-32 bg-slate-200 rounded mx-auto" />
              <div className="h-3 w-48 bg-slate-100 rounded mx-auto" />
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
                <CalendarDays className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Tidak Ada Jadwal Latihan</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Tidak ada agenda latihan yang ditemukan pada filter kalender yang sedang aktif.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                {selectedDay && (
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="text-xs font-bold bg-slate-900 text-white px-3.5 py-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Lihat Semua Hari
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 px-1 pb-1">
                <div className="flex items-center space-x-2 min-w-0">
                  <h3 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                    Agenda Sesi Lapangan
                  </h3>
                  <span className="bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0">
                    {filteredSessions.length} Sesi
                  </span>
                </div>

                {selectedDay ? (
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="inline-flex items-center space-x-1 bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-sky-200/70 transition-colors cursor-pointer flex-shrink-0"
                    title="Reset filter dan tampilkan semua jadwal"
                  >
                    <span>Filter: {selectedDay}</span>
                    <X className="w-3 h-3 text-sky-500 ml-1" />
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400 font-medium flex-shrink-0">
                    Semua Jadwal
                  </span>
                )}
              </div>

              {filteredSessions.map((session) => (
                <CoachSessionCard
                  key={session.id}
                  item={session}
                  isSelected={selectedDay === session.sessionDate}
                  isAdmin={isAdmin}
                  onReschedule={(s) => setRescheduleTargetSession(s)}
                  onCancel={(s) => setCancelTargetSession(s)}
                  onOpenMateri={(item) => {
                    setSelectedMateriSession(item);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  onOpenSession={handleOpenSession}
                  onCompleteSession={handleCompleteSession}
                  onViewAttendance={(item) => router.push(`/pelatih/absensi?session_id=${encodeURIComponent(item.id)}&view=true`)}
                  onShowQr={handleShowQr}
                />
              ))}
            </>
          )}
        </div>
      )}

      {/* BOTTOM SHEET DRAWER QR CODE PRESENSI (SEPERTI EDIT PROFIL & PILIH KELOMPOK USIA) */}
      <CoachSessionQrModal
        session={activeQrSession}
        isOpen={Boolean(activeQrSession)}
        onClose={() => setActiveQrSession(null)}
        onCompleteSession={handleCompleteSession}
      />

      {/* BOTTOM SHEET DRAWER PEMILIHAN KELOMPOK USIA & TIM (STAFF) */}
      {isStaff && isSquadModalOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setIsSquadModalOpen(false)}
          />

          {/* Sheet Container */}
          <div className="relative w-full max-w-md mx-auto h-full flex flex-col justify-end pointer-events-none z-10">
            <div
              className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.25)] border-t border-slate-100 max-h-[85vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Handle */}
              <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

              {/* Sheet Header */}
              <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#0D47A1] border border-blue-100 flex items-center justify-center shrink-0 shadow-xs">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                        {kuFilter === "ALL" ? "Daftar Semua Tim SSB" : `Daftar Tim di ${kuFilter}`}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[10px] font-bold text-[#0D47A1]">
                        Staff
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-medium">
                      {kuFilter === "ALL"
                        ? "Pilih tim untuk melihat jadwal seluruh kelompok usia"
                        : `Pilih skuad resmi di ${kuFilter} untuk melihat jadwal latihan`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSquadModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filter Kelompok Usia Pills (Dinamis dari Data API /pwa/employee/sessions/filters) */}
              <div className="flex items-center border-b border-slate-100 px-5 py-2.5 bg-slate-50/70 gap-2 shrink-0 overflow-x-auto no-scrollbar">
                {dynamicKuOptions.map((opt) => {
                  const isActive = kuFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setKuFilter(opt.value);
                        setSelectedAgeClassId(opt.id);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1 shrink-0 ${
                        isActive
                          ? "bg-[#0D47A1] text-white shadow-xs ring-2 ring-blue-500/20"
                          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      {opt.value === "ALL" ? (
                        <>
                          <Layers className="w-3 h-3 mr-1 opacity-80" />
                          <span>Semua</span>
                        </>
                      ) : (
                        <span>{opt.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Compact Search Bar */}
              <div className="px-5 py-2.5 border-b border-slate-100 shrink-0 bg-white">
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Cari tim, pelatih, atau kelompok usia..."
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                  {modalSearch && (
                    <button
                      type="button"
                      onClick={() => setModalSearch("")}
                      className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Squads List */}
              <div className="overflow-y-auto px-5 py-3 space-y-2.5 flex-1">
                {modalFilteredSquads.map((squad) => {
                  const isSelected = squad.id === selectedSquadId;
                  const badgeInfo = getTeamBadgeDetails(squad.teamName);
                  const TeamIcon = badgeInfo.icon;

                  return (
                    <button
                      key={squad.id}
                      type="button"
                      onClick={() => {
                        setSelectedSquadId(squad.id);
                        if (squad.ageClassId) {
                          setSelectedAgeClassId(squad.ageClassId);
                        }
                        if (squad.ku && squad.ku !== "-") {
                          setKuFilter(squad.ku);
                        }
                        setIsSquadModalOpen(false);
                        toast.success(`Jadwal beralih ke ${squad.ku} (${squad.teamName})`);
                      }}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3.5 relative overflow-hidden group ${
                        isSelected
                          ? "bg-blue-50/70 border-blue-500 shadow-sm ring-2 ring-blue-500/25"
                          : "bg-white border-slate-200/80 hover:border-blue-300 hover:bg-slate-50/70 hover:shadow-xs"
                      }`}
                    >
                      {/* Badge Themed Icon & Age */}
                      <div
                        className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center shrink-0 shadow-2xs transition-transform group-hover:scale-105 ${
                          isSelected ? "bg-[#0D47A1] text-white" : badgeInfo.iconBg
                        }`}
                      >
                        <TeamIcon className="w-5 h-5" />
                        <span className="text-[9px] font-black tracking-tight mt-0.5 opacity-90">
                          {squad.ku}
                        </span>
                      </div>

                      {/* Detail Info Skuad */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <div className="flex items-center space-x-2 min-w-0">
                            <h4
                              className={`text-sm font-bold truncate ${
                                isSelected ? "text-blue-950" : "text-slate-800"
                              }`}
                            >
                              {squad.teamName}
                            </h4>
                          </div>

                          {isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded-full border border-slate-300 group-hover:border-blue-400 flex items-center justify-center shrink-0" />
                          )}
                        </div>

                        {squad.name && squad.name !== squad.teamName && (
                          <p className="text-[11px] text-slate-500 font-medium truncate mb-2">
                            {squad.name}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600">
                          {squad.schedule && (
                            <span className="font-semibold text-blue-700 bg-blue-50/90 px-2 py-0.5 rounded-md border border-blue-100 flex items-center space-x-1">
                              <Clock className="w-3 h-3 text-blue-600" />
                              <span>{squad.schedule.split("•")[0]?.trim()}</span>
                            </span>
                          )}

                          {Array.isArray(squad.students) && squad.students.length > 0 && (
                            <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60 flex items-center space-x-1">
                              <Users className="w-3 h-3 text-slate-500" />
                              <span>{squad.students.length} Siswa</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}

                {modalFilteredSquads.length === 0 && (
                  <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center">
                    <Search className="w-8 h-8 text-slate-300 mb-2" />
                    <p className="font-medium text-slate-500">Tidak ada skuad yang cocok</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Coba ubah kata kunci atau pilih kelompok usia lain.
                    </p>
                  </div>
                )}
              </div>

              {/* Sheet Footer */}
              <div className="p-4 border-t border-slate-100 bg-white flex items-center justify-between shrink-0">
                <span className="flex items-center space-x-1.5 font-semibold text-slate-600 text-xs">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    Menampilkan {modalFilteredSquads.length} dari {availableSquads.length} Tim
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsSquadModalOpen(false)}
                  className="py-2.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}



      {/* BOTTOM SHEET DRAWER EDIT SESI (RESCHEDULE & BATALKAN) */}
      <AdminRescheduleModal
        session={rescheduleTargetSession}
        isOpen={Boolean(rescheduleTargetSession)}
        onClose={() => setRescheduleTargetSession(null)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["schedules"] });
        }}
        onCancelSuccess={(sessionId) => {
          setSessionStatusOverrides((prev) => ({ ...prev, [sessionId]: "cancelled" }));
          queryClient.invalidateQueries({ queryKey: ["schedules"] });
        }}
      />

      {/* MODAL BATALKAN SESI ADMIN */}
      <AdminCancelSessionModal
        session={cancelTargetSession}
        isOpen={Boolean(cancelTargetSession)}
        onClose={() => setCancelTargetSession(null)}
        onSuccess={(sessionId) => {
          setSessionStatusOverrides((prev) => ({ ...prev, [sessionId]: "cancelled" }));
          queryClient.invalidateQueries({ queryKey: ["schedules"] });
        }}
      />
    </div>
  );
}
