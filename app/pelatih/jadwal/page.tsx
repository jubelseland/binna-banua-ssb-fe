"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useQueryClient } from "@tanstack/react-query";
import { useCoachSchedules, useOpenCoachSession, useCloseCoachSession } from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import { CoachSessionQrModal } from "@/components/features/schedules/coach-session-qr-modal";
import { AdminRescheduleModal } from "@/components/features/schedules/admin-reschedule-modal";
import { AdminCancelSessionModal } from "@/components/features/schedules/admin-cancel-session-modal";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  ArrowLeft,
  Calendar,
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
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";

// =========================================================
// TYPES & CONSTANTS
// =========================================================
export type FilterScope = "weekly" | "monthly" | "period";
export type DayStatus = "completed" | "opened" | "material" | "cancelled" | "none";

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
  coach: string;
  materi: string;
  isToday: boolean;
  periodName: string;
  status: "scheduled" | "opened" | "completed" | "cancelled";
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

function isUuid(val?: string | null): boolean {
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
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center flex-wrap gap-x-3.5 gap-y-1 text-[11px] font-medium text-slate-500 pt-2.5 mt-1 border-t border-slate-200/50">
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-sky-500" />
        <span>{t("student_schedule_status_material")}</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        <span>{t("student_schedule_status_opened")}</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span>{t("student_schedule_status_completed")}</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-rose-500" />
        <span>{t("student_schedule_status_cancelled")}</span>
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
  const { t } = useTranslation();
  const hasMateri = Boolean(item.materi && item.materi !== "-");
  const handleOpenSession = onOpenSession || onOpenAbsensi;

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
            {t("student_schedule_coach_label")}: <strong className="text-slate-900">{item.coach}</strong>
          </span>
        </div>

        {hasMateri ? (
          <button
            type="button"
            onClick={() => onOpenMateri(item)}
            className="flex items-center w-full text-left text-slate-700 font-semibold pt-1 rounded-xl hover:bg-sky-50/80 active:scale-[0.99] transition-all cursor-pointer -mx-1 px-1 py-1"
            aria-label={t("student_schedule_materi_open")}
          >
            <BookOpen className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
            <span className="flex-1 min-w-0">
              {t("student_schedule_materi_label")}:{" "}
              <strong className="text-sky-700 underline decoration-sky-300 underline-offset-2">
                {item.materi}
              </strong>
            </span>
            <ChevronRight className="w-4 h-4 text-sky-500 flex-shrink-0 ml-1" />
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

      <div className="pt-3 mt-3 border-t border-slate-50 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
          <Users className="w-3.5 h-3.5 text-slate-500" />
          {item.ku}
        </span>

        {/* ACTION BUTTON BERDASARKAN STATUS SESI */}
        {item.status === "cancelled" ? (
          <button
            type="button"
            disabled
            className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-rose-500 bg-rose-50/70 px-3 py-1.5 rounded-xl border border-rose-200/60 cursor-not-allowed opacity-85 select-none"
          >
            <XCircle className="w-3.5 h-3.5 text-rose-500" />
            <span>Sesi Dibatalkan</span>
          </button>
        ) : item.status === "completed" ? (
          <button
            type="button"
            onClick={() => {
              if (onViewAttendance) {
                onViewAttendance(item);
              } else if (handleOpenSession) {
                handleOpenSession(item);
              }
            }}
            className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl border border-emerald-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Lihat Presensi</span>
          </button>
        ) : item.status === "opened" ? (
          <div className="flex items-center gap-1.5">
            {onShowQr && (
              <button
                type="button"
                onClick={() => onShowQr(item)}
                className="inline-flex items-center space-x-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-2.5 py-1.5 rounded-xl border border-sky-100 transition-colors cursor-pointer active:scale-95"
                title="Tampilkan QR Presensi"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">QR Code</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (onCompleteSession) {
                  onCompleteSession(item);
                } else if (handleOpenSession) {
                  handleOpenSession(item);
                }
              }}
              className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-xl border border-amber-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Selesaikan Sesi</span>
            </button>
          </div>
        ) : (
          handleOpenSession && (
            <button
              type="button"
              onClick={() => handleOpenSession(item)}
              className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-xl border border-sky-100 transition-colors cursor-pointer active:scale-95 shadow-2xs"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Buka Sesi Latihan</span>
            </button>
          )
        )}
      </div>

      {/* FITUR KHUSUS ADMIN: RESCHEDULE & BATALKAN SESI (HANYA MUNCUL DI ROLE ADMIN/PEGAWAI) */}
      {isAdmin && item.status !== "cancelled" && item.status !== "completed" && (
        <div className="flex items-center gap-1.5 pt-2.5 mt-2.5 border-t border-dashed border-slate-200/80 justify-end">
          <span className="text-[10px] text-slate-400 font-semibold mr-auto uppercase tracking-wider">
            Admin Akses:
          </span>
          {onReschedule && (
            <button
              type="button"
              onClick={() => onReschedule(item)}
              className="inline-flex items-center space-x-1 text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 transition-all cursor-pointer active:scale-95 shadow-2xs"
            >
              <CalendarClock className="w-3 h-3 text-amber-600" />
              <span>Reschedule</span>
            </button>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={() => onCancel(item)}
              className="inline-flex items-center space-x-1 text-[10px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 transition-all cursor-pointer active:scale-95 shadow-2xs"
            >
              <XCircle className="w-3 h-3 text-rose-500" />
              <span>Batalkan</span>
            </button>
          )}
        </div>
      )}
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
  const userName = user?.name || "Coach SSB";

  const isAdmin =
    user?.active_actor === "employee" ||
    user?.role === "admin" ||
    user?.role === "employee" ||
    Boolean(user?.profiles?.employee);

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

  // Query params dinamis untuk endpoint backend /pwa/coach/sessions
  const apiQueryParams = useMemo(() => {
    if (filterScope === "weekly") {
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      return {
        date_from: formatToIsoDate(currentWeekMonday),
        date_to: formatToIsoDate(endOfWeek),
        scope: "week",
        sort: "session_date",
      };
    } else if (filterScope === "monthly") {
      const y = currentMonthDate.getFullYear();
      const m = currentMonthDate.getMonth();
      const firstDay = new Date(y, m, 1);
      const lastDay = new Date(y, m + 1, 0);
      return {
        date_from: formatToIsoDate(firstDay),
        date_to: formatToIsoDate(lastDay),
        month: m + 1,
        year: y,
        scope: "month",
        sort: "session_date",
      };
    } else {
      return {
        period: "active",
        scope: "period",
        sort: "session_date",
      };
    }
  }, [filterScope, currentWeekMonday, currentMonthDate]);

  // Fetch coach schedules from API (/pwa/coach/sessions)
  const { data: apiSchedulesData, isLoading: isSchedulesLoading } = useCoachSchedules(apiQueryParams);

  // Unpack array sesi jika API membungkus data dalam struktur bersarang
  const rawSessionsList = useMemo(() => {
    if (!apiSchedulesData) return [];
    if (Array.isArray(apiSchedulesData)) return apiSchedulesData;
    const obj = apiSchedulesData as any;
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.sessions)) return obj.sessions;
    if (Array.isArray(obj.schedules)) return obj.schedules;
    if (Array.isArray(obj.items)) return obj.items;
    if (obj.data && typeof obj.data === "object") {
      if (Array.isArray(obj.data.data)) return obj.data.data;
      if (Array.isArray(obj.data.sessions)) return obj.data.sessions;
      if (Array.isArray(obj.data.schedules)) return obj.data.schedules;
      if (Array.isArray(obj.data.items)) return obj.data.items;
    }
    return [];
  }, [apiSchedulesData]);

  // State QR Modal & Override Status Lokal
  const [activeQrSession, setActiveQrSession] = useState<TrainingSession | null>(null);
  const [sessionStatusOverrides, setSessionStatusOverrides] = useState<Record<string, "scheduled" | "opened" | "completed" | "cancelled">>({});

  const openSessionMutation = useOpenCoachSession();
  const closeSessionMutation = useCloseCoachSession();

  // Handler membuka sesi latihan
  const handleOpenSession = async (session: TrainingSession) => {
    // Optimistic: update status sesi lokal ke 'opened'
    setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "opened" }));

    // Tampilkan QR Code modal
    setActiveQrSession({ ...session, status: "opened" });
    toast.success("Sesi latihan dibuka! QR Code presensi siap dipindai siswa.");

    try {
      await openSessionMutation.mutateAsync(session.id);
    } catch (err: any) {
      console.warn("Info API (menjalankan sesi dengan status lokal):", err?.message);
    }
  };

  // Handler menyelesaikan sesi latihan
  const handleCompleteSession = async (session: TrainingSession) => {
    // Optimistic: update status sesi lokal ke 'completed'
    setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "completed" }));

    if (activeQrSession?.id === session.id) {
      setActiveQrSession(null);
    }
    toast.success("Sesi latihan berhasil diselesaikan!");

    try {
      await closeSessionMutation.mutateAsync(session.id);
    } catch (err: any) {
      console.warn("Info API (menyelesaikan sesi dengan status lokal):", err?.message);
    }
  };

  const handleShowQr = (session: TrainingSession) => {
    setActiveQrSession(session);
  };

  // Normalisasi data sesi pelatih
  const allSessions: TrainingSession[] = useMemo(() => {
    if (!rawSessionsList || rawSessionsList.length === 0) {
      return [];
    }

    return rawSessionsList.map((sch: any) => {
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
          : sch.location?.name || sch.venue || "Lapangan Utama SSB Binna Banua";
      const ku =
        sch.batch?.name ||
        sch.batch_name ||
        sch.ku ||
        sch.age_group ||
        (sch.team ? sch.team.name : null) ||
        "KU-15 & KU-17";
      const coach = sch.coach?.name || sch.coach_name || userName || "Pelatih";
      const materi =
        sch.material_title ||
        sch.topic ||
        sch.notes ||
        sch.materi ||
        "Materi Latihan Reguler";
      const status = sessionStatusOverrides[String(sch.id)] || resolveSessionStatus(sch);

      const dayIdx = schDate.getDay();
      const monthIdx = schDate.getMonth();
      const dayName = DAY_NAMES[dayIdx];
      const fullDate = `${schDate.getDate()} ${MONTH_NAMES[monthIdx]} ${schDate.getFullYear()}`;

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
        coach,
        materi,
        isToday,
        periodName: sch.period?.name || sch.period_name || "Musim 2025/2026",
        status,
      };
    });
  }, [rawSessionsList, todayIso, userName, sessionStatusOverrides]);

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
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* HEADER UTAMA */}
      <div className="bg-white px-4 sm:px-5 pt-5 pb-3.5 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between gap-2">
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

        {/* KALENDER STRIP MINGGUAN / BULANAN */}
        {!selectedMateriSession && (
          <div className="mt-4">
            {filterScope === "weekly" && (
              <div className="bg-slate-50/80 border border-slate-100 rounded-3xl p-4 shadow-xs">
                <div className="flex items-center justify-between mb-3 px-1">
                  <button
                    onClick={handlePrevWeek}
                    className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
                    aria-label="Minggu Sebelumnya"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                    {weekRangeTitle}
                  </h2>

                  <button
                    onClick={handleNextWeek}
                    className="w-9 h-9 rounded-full bg-slate-200/60 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
                    aria-label="Minggu Berikutnya"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {weekDays.map((item) => {
                    const isSelected = selectedDay === item.dateIso;
                    return (
                      <button
                        key={item.dateIso}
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
                        className={`flex flex-col items-center justify-center py-3 px-1 rounded-2xl transition-all cursor-pointer relative ${
                          isSelected
                            ? "bg-slate-950 text-white shadow-md scale-[1.03]"
                            : "hover:bg-slate-200/50"
                        }`}
                      >
                        <span
                          className={`text-[11px] font-semibold mb-1 ${
                            isSelected ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {item.dayShort}
                        </span>
                        <span className="text-sm sm:text-base font-bold tracking-tight">
                          {item.dateNum}
                        </span>

                        <span
                          className={`w-1.5 h-1.5 rounded-full mt-1.5 transition-all ${
                            item.dayStatus === "opened"
                              ? "bg-amber-500"
                              : item.dayStatus === "completed"
                              ? "bg-emerald-500"
                              : item.dayStatus === "cancelled"
                              ? "bg-rose-500"
                              : item.dayStatus === "material"
                              ? "bg-sky-500"
                              : "bg-transparent"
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
                        Musim Kompetisi & Pembinaan 2025/2026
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
        <div className="p-5 max-w-lg mx-auto w-full space-y-5">
          <div className="space-y-4 animate-in fade-in duration-200">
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
              filteredSessions.map((session) => (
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
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL QR CODE PRESENSI PELATIH */}
      <CoachSessionQrModal
        session={activeQrSession}
        isOpen={Boolean(activeQrSession)}
        onClose={() => setActiveQrSession(null)}
        onCompleteSession={handleCompleteSession}
      />



      {/* MODAL RESCHEDULE SESI ADMIN */}
      <AdminRescheduleModal
        session={rescheduleTargetSession}
        isOpen={Boolean(rescheduleTargetSession)}
        onClose={() => setRescheduleTargetSession(null)}
        onSuccess={() => {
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

      {/* BILAH NAVIGASI RESMI */}
      <MobileDock />
    </div>
  );
}
