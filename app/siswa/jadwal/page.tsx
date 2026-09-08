"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useStudentSessions, useStudentProfile } from "@/lib/api/students/use-students";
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
  BookOpen,
} from "lucide-react";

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

function resolveSessionCoach(sch: any): string {
  if (typeof sch.coach === "string" && sch.coach.trim() && !isUuid(sch.coach)) {
    return sch.coach.trim();
  }
  if (sch.coach && typeof sch.coach === "object") {
    const name = sch.coach.name || sch.coach.nama;
    if (typeof name === "string" && name.trim() && !isUuid(name)) return name.trim();
  }
  if (sch.coach_profile && typeof sch.coach_profile === "object") {
    const name = sch.coach_profile.name || sch.coach_profile.user?.name;
    if (typeof name === "string" && name.trim() && !isUuid(name)) return name.trim();
  }
  const fallback = sch.coach_name || sch.nama_pelatih;
  if (typeof fallback === "string" && fallback.trim() && !isUuid(fallback)) {
    return fallback.trim();
  }
  return "-";
}

function resolveSessionMateri(sch: any): string {
  const raw =
    sch.training_focus ||
    sch.materi ||
    sch.materi_latihan ||
    sch.topic ||
    sch.topic_title ||
    sch.title ||
    sch.notes ||
    sch.catatan ||
    sch.theme ||
    sch.deskripsi ||
    sch.description;

  if (typeof raw === "string" && raw.trim() && !isUuid(raw)) {
    return raw.trim();
  }
  if (Array.isArray(raw) && raw.length > 0) {
    const first = raw[0];
    const val = typeof first === "string" ? first : first?.title || first?.name || first?.topic;
    if (typeof val === "string" && val.trim() && !isUuid(val)) return val.trim();
  }
  if (raw && typeof raw === "object") {
    const val = raw.title || raw.name || raw.topic;
    if (typeof val === "string" && val.trim() && !isUuid(val)) return val.trim();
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
    <div className="flex items-center justify-center flex-wrap gap-x-3.5 gap-y-1 text-[11px] font-medium text-slate-500 pt-2.5 mt-1 border-t border-slate-200/50">
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-sky-500" />
        <span>Materi Latihan</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        <span>Sesi Dibuka</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span>Sesi Selesai</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2 h-2 rounded-full bg-rose-500" />
        <span>Dibatalkan</span>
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

function SessionCardItem({ item, isSelected }: { item: TrainingSession; isSelected: boolean }) {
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
          {item.status === "cancelled" ? (
            <span className="bg-rose-50 text-rose-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-rose-200">
              Sesi Dibatalkan
            </span>
          ) : item.status === "opened" ? (
            <span className="bg-amber-50 text-amber-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-amber-200">
              Sesi Dibuka
            </span>
          ) : item.status === "completed" ? (
            <span className="bg-emerald-50 text-emerald-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-emerald-200">
              Sesi Selesai
            </span>
          ) : (
            <span className="bg-sky-50 text-sky-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-sky-200">
              Materi Latihan
            </span>
          )}
          {item.isToday && (
            <span className="bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-slate-200">
              Hari Ini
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
            Pelatih Pembina: <strong className="text-slate-900">{item.coach}</strong>
          </span>
        </div>

        <div className="flex items-center text-slate-700 font-semibold pt-1">
          <BookOpen className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
          <span>
            Materi: <strong className="text-slate-900">{item.materi}</strong>
          </span>
        </div>
      </div>

      <div className="pt-3 mt-3 border-t border-slate-50 flex items-center">
        <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
          👥 {item.ku}
        </span>
      </div>
    </div>
  );
}

// =========================================================
// MAIN PAGE COMPONENT
// =========================================================
export default function StudentSchedulePage() {
  const router = useRouter();

  const [filterScope, setFilterScope] = useState<FilterScope>("weekly");
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  // PROFIL SISWA AKTIF UNTUK RESOLVE KELAS SISWA
  const { data: studentProfile } = useStudentProfile();

  const studentClassName = useMemo(() => {
    let p = studentProfile as any;
    if (!p && typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("pwa-user-storage");
        if (saved) {
          p = JSON.parse(saved);
        }
      } catch {
        // ignore
      }
    }
    if (!p) return null;

    const candidates = [
      p.groupClass,
      p.group_class,
      p.kelas,
      p.class_name,
      p.class_code,
      p.squad_name,
      p.batch_name,
      p.squad?.age_class?.name,
      p.squad?.age_class?.code,
      p.squad?.ageClass?.name,
      p.squad?.ageClass?.code,
      typeof p.squad === "string" ? p.squad : p.squad?.name,
      typeof p.batch === "string" ? p.batch : p.batch?.name,
    ];

    for (const cand of candidates) {
      if (typeof cand === "string" && cand.trim() && !isUuid(cand)) {
        return cand.trim();
      }
    }

    if (p.age !== undefined && p.age !== null) {
      return `U ${p.age}`;
    }

    return null;
  }, [studentProfile]);

  // QUERY PARAMS UNTUK BACKEND API
  const apiQueryParams = useMemo(() => {
    if (filterScope === "weekly") {
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      return {
        date_from: formatToIsoDate(currentWeekMonday),
        date_to: formatToIsoDate(endOfWeek),
        scope: "week",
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
      };
    } else {
      return {
        period: "active",
        scope: "period",
      };
    }
  }, [filterScope, currentWeekMonday, currentMonthDate]);

  const { data: apiSessionsData } = useStudentSessions(apiQueryParams);

  // UNPACK DATA ARRAY
  const rawSessionsList = useMemo(() => {
    if (!apiSessionsData) return null;
    if (Array.isArray(apiSessionsData)) return apiSessionsData;
    const obj = apiSessionsData as any;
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
    return null;
  }, [apiSessionsData]);

  // NORMALISASI MODEL SESI
  const allSessions: TrainingSession[] = useMemo(() => {
    if (!rawSessionsList || rawSessionsList.length === 0) {
      return [];
    }

    return rawSessionsList.map((sch: any, idx: number) => {
      const dateVal = sch.session_date || sch.date || sch.tanggal || sch.start_date || sch.created_at;
      let schDate = new Date();
      if (dateVal) {
        const parsed = new Date(dateVal);
        if (!isNaN(parsed.getTime())) {
          schDate = parsed;
        }
      }

      const sessionDate = formatToIsoDate(schDate);
      const isToday = Boolean(sch.is_today || sch.isToday || sessionDate === todayIso);
      const time = resolveSessionTime(sch);

      const rawLoc = sch.location || sch.lokasi || sch.venue || sch.field;
      const location = typeof rawLoc === "string" && rawLoc.trim() && !isUuid(rawLoc) ? rawLoc.trim() : "-";

      // RESOLVE NAMA KELAS TANPA RAW UUID / ID
      let kuName = "";
      const getClean = (val: any): string => {
        if (typeof val === "string" && val.trim() && !isUuid(val)) {
          return val.trim();
        }
        return "";
      };

      if (sch.squad && typeof sch.squad === "object") {
        const ageCls = sch.squad.age_class || sch.squad.ageClass;
        if (ageCls && typeof ageCls === "object") {
          kuName = getClean(ageCls.name) || getClean(ageCls.code);
        }
        if (!kuName && sch.squad.name) {
          kuName = getClean(sch.squad.name);
        }
      } else if (typeof sch.squad === "string") {
        kuName = getClean(sch.squad);
      }

      if (!kuName && sch.tournament_team && typeof sch.tournament_team === "object") {
        const tSquad = sch.tournament_team.squad;
        const tAgeCls = tSquad?.age_class || tSquad?.ageClass;
        kuName =
          getClean(tAgeCls?.name) ||
          getClean(tAgeCls?.code) ||
          getClean(tSquad?.name) ||
          getClean(sch.tournament_team.name);
      }

      if (!kuName) {
        kuName =
          getClean(sch.class_name) ||
          getClean(sch.kelas_name) ||
          getClean(sch.squad_name) ||
          getClean(sch.batch_name) ||
          getClean(sch.age_class_name) ||
          getClean(sch.ku) ||
          getClean(sch.age_group) ||
          getClean(sch.age_class);
      }

      if (!kuName && studentClassName && !isUuid(studentClassName)) {
        kuName = studentClassName.trim();
      }

      if (!kuName || isUuid(kuName)) {
        kuName = "-";
      }

      const coach = resolveSessionCoach(sch);
      const materi = resolveSessionMateri(sch);

      let periodName = "-";
      if (sch.training_period && typeof sch.training_period === "object") {
        periodName = sch.training_period.name || periodName;
      } else if (sch.period && typeof sch.period === "object") {
        periodName = sch.period.name || periodName;
      }

      const status = resolveSessionStatus(sch);

      return {
        id: String(sch.id || `ses-${idx}`),
        sessionDate,
        rawDate: schDate,
        dateStr: schDate.getDate().toString(),
        dayName: DAY_NAMES[schDate.getDay()],
        fullDate: `${schDate.getDate()} ${MONTH_NAMES[schDate.getMonth()]} ${schDate.getFullYear()}`,
        time,
        location,
        ku: kuName,
        coach,
        materi,
        isToday,
        periodName,
        status,
      };
    });
  }, [rawSessionsList, todayIso, studentClassName]);

  // AKTIF PERIODE INFO (DARI DATA API NYATA, TIDAK ADA DUMMY)
  const activePeriodInfo = useMemo(() => {
    const firstWithPeriod = allSessions.find((s) => s.periodName && s.periodName !== "-");
    const currentYear = new Date().getFullYear();
    return {
      name: firstWithPeriod?.periodName || `Tahun Ajaran ${currentYear}`,
    };
  }, [allSessions]);

  // STRIP 7 HARI MINGGUAN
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

  // FILTER SESI SESUAI MODE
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
              onClick={() => router.push("/siswa/dashboard")}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight whitespace-nowrap">
                Jadwal Latihan
              </h1>
            </div>
          </div>

          {/* DROPDOWN FILTERING */}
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

        {/* KALENDER INTERAKTIF */}
        <div className="mt-4 animate-in fade-in duration-200">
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
                      <span
                        className={`text-sm sm:text-base font-extrabold ${
                          isSelected ? "text-white" : "text-slate-800"
                        }`}
                      >
                        {item.dateNum}
                      </span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-2 transition-all ${
                          item.dayStatus === "opened"
                            ? "bg-amber-500 shadow-xs ring-1 ring-amber-300/60"
                            : item.dayStatus === "completed"
                            ? "bg-emerald-500 shadow-xs ring-1 ring-emerald-300/60"
                            : item.dayStatus === "cancelled"
                            ? "bg-rose-500 shadow-xs ring-1 ring-rose-300/60"
                            : item.dayStatus === "material"
                            ? "bg-sky-500 shadow-xs ring-1 ring-sky-300/60"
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
                if (iso && dayNum) {
                  toast.info(`Memfilter tanggal ${dayNum} ${monthTitle}`, { duration: 1000 });
                } else {
                  toast.info(`Menampilkan seluruh sesi ${monthTitle}`, { duration: 1000 });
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
                if (iso && dayNum) {
                  toast.info(`Memfilter tanggal ${dayNum} ${monthTitle}`, { duration: 1000 });
                } else {
                  toast.info(`Menampilkan seluruh sesi ${monthTitle}`, { duration: 1000 });
                }
              }}
              allSessions={allSessions}
              monthTitle={monthTitle}
              headerBanner={
                <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-200/60">
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                        Periode Akademik Aktif
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight mt-0.5">
                      {activePeriodInfo.name}
                    </h2>
                  </div>
                  <div className="bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[11px] font-bold px-2.5 py-1 rounded-full">
                    Aktif
                  </div>
                </div>
              }
            />
          )}
        </div>
      </div>

      {/* DAFTAR JADWAL SESI */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        <div className="space-y-4 animate-in fade-in duration-200">
          {filteredSessions.length === 0 ? (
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

              {selectedDay && (
                <div className="pt-2 flex justify-center">
                  <button
                    onClick={() => setSelectedDay(null)}
                    className="text-xs font-bold bg-slate-900 text-white px-3.5 py-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Lihat Semua Hari
                  </button>
                </div>
              )}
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
                    <span className="text-sky-500 hover:text-sky-800 font-bold ml-1 text-xs">✕</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400 font-medium flex-shrink-0">
                    Semua Jadwal
                  </span>
                )}
              </div>

              {filteredSessions.map((item) => (
                <SessionCardItem
                  key={item.id}
                  item={item}
                  isSelected={item.sessionDate === selectedDay}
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
