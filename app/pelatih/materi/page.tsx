"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Layers,
} from "lucide-react";

export type FilterScope = "all" | "weekly" | "monthly";

export interface TrainingMaterial {
  id: string;
  title: string;
  dayName?: string;
  dateStr?: string;
  weekIndex?: number; // 0, 1, 2, 3
}

export interface MaterialGroup {
  id: string;
  title: string;
  dateLabel?: string;
  items: TrainingMaterial[];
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

function findDayInWeekRange(
  year: number,
  month: number,
  startDay: number,
  endDay: number,
  targetDayOfWeek: number
): number {
  for (let day = startDay; day <= endDay; day++) {
    const testDate = new Date(year, month, day);
    if (testDate.getDay() === targetDayOfWeek) {
      return day;
    }
  }
  return targetDayOfWeek === 3 ? Math.min(startDay + 2, endDay) : Math.min(startDay + 5, endDay);
}

const DEFAULT_MATERIALS: TrainingMaterial[] = [
  {
    id: "mat-1",
    title: "Teknik Dasar Passing & First Touch: Kontrol Kaki Bagian Dalam",
    dayName: "Rabu",
    weekIndex: 0,
  },
  {
    id: "mat-2",
    title: "Dribbling & Ball Mastery: Kontrol Rapat dan Kelincahan Melewati Lawan",
    dayName: "Sabtu",
    weekIndex: 0,
  },
  {
    id: "mat-3",
    title: "Shooting & Finishing: Akurasi Tendangan Punggung Kaki dan Penempatan Sudut",
    dayName: "Rabu",
    weekIndex: 1,
  },
  {
    id: "mat-4",
    title: "Taktik Bertahan: Zonal Marking, Body Shape, dan Disiplin Blok Pertahanan",
    dayName: "Sabtu",
    weekIndex: 1,
  },
  {
    id: "mat-5",
    title: "Transisi Cepat: Menyerang ke Bertahan (Counter-Pressing)",
    dayName: "Rabu",
    weekIndex: 2,
  },
  {
    id: "mat-6",
    title: "Small-Sided Games: Game Simulasi 4v4 & 7v7 dengan Batasan Sentuhan",
    dayName: "Sabtu",
    weekIndex: 2,
  },
  {
    id: "mat-7",
    title: "Set Piece & Corner Kick: Skema Bola Mati dan Umpan Silang",
    dayName: "Rabu",
    weekIndex: 3,
  },
  {
    id: "mat-8",
    title: "Agility & Footwork: Kelincahan Langkah, Koordinasi Tangga, dan Kecepatan Reaksi",
    dayName: "Sabtu",
    weekIndex: 3,
  },
];

export default function CoachMateriPage() {
  const router = useRouter();

  // Default saat pertama dibuka langsung menampilkan "Semua"
  const [filterScope, setFilterScope] = useState<FilterScope>("all");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // State untuk melihat detail materi
  const [selectedMaterial, setSelectedMaterial] = useState<TrainingMaterial | null>(null);

  const { data: materialDetail, isLoading: isMaterialLoading } = useSessionMaterial(
    selectedMaterial?.id,
    { title: selectedMaterial?.title }
  );

  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });

  // Handle click outside dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch coach schedules from backend API
  const { data: apiSchedules } = useCoachSchedules({ sort: "-session_date" });

  // Navigation handlers
  const handlePrevWeek = () => {
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() - 7);
    setCurrentWeekMonday(next);
  };

  const handleNextWeek = () => {
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() + 7);
    setCurrentWeekMonday(next);
  };

  const handlePrevMonth = () => {
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() - 1);
    setCurrentMonthDate(next);
  };

  const handleNextMonth = () => {
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() + 1);
    setCurrentMonthDate(next);
  };

  // Label rentang minggu (misal: "8 - 14 Sep 2026")
  const weekRangeTitle = useMemo(() => {
    const start = new Date(currentWeekMonday);
    const end = new Date(currentWeekMonday);
    end.setDate(start.getDate() + 6);

    const startDay = start.getDate();
    const endDay = end.getDate();
    const startMonth = MONTH_SHORT_NAMES[start.getMonth()];
    const endMonth = MONTH_SHORT_NAMES[end.getMonth()];
    const year = end.getFullYear();

    if (start.getMonth() === end.getMonth()) {
      return `${startDay} - ${endDay} ${startMonth} ${year}`;
    }
    return `${startDay} ${startMonth} - ${endDay} ${endMonth} ${year}`;
  }, [currentWeekMonday]);

  // Label bulan (misal: "September 2026")
  const monthTitle = useMemo(() => {
    return `${MONTH_NAMES[currentMonthDate.getMonth()]} ${currentMonthDate.getFullYear()}`;
  }, [currentMonthDate]);

  const currentScopeLabel = useMemo(() => {
    if (filterScope === "all") return "Semua";
    if (filterScope === "weekly") return "Mingguan";
    return "Bulanan";
  }, [filterScope]);

  // Grouping materi
  const groupedSections = useMemo<MaterialGroup[]>(() => {
    // -----------------------------------------------------------------------
    // 1. MODE SEMUA: Ambil data 1 periode dengan pembatas di setiap bulannya
    // -----------------------------------------------------------------------
    if (filterScope === "all") {
      const currentYear = new Date().getFullYear();
      const isSecondHalf = new Date().getMonth() >= 6;
      const periodMonths = isSecondHalf
        ? [
            { name: "Juli", shortName: "Jul", monthIndex: 6 },
            { name: "Agustus", shortName: "Agu", monthIndex: 7 },
            { name: "September", shortName: "Sep", monthIndex: 8 },
            { name: "Oktober", shortName: "Okt", monthIndex: 9 },
            { name: "November", shortName: "Nov", monthIndex: 10 },
            { name: "Desember", shortName: "Des", monthIndex: 11 },
          ]
        : [
            { name: "Januari", shortName: "Jan", monthIndex: 0 },
            { name: "Februari", shortName: "Feb", monthIndex: 1 },
            { name: "Maret", shortName: "Mar", monthIndex: 2 },
            { name: "April", shortName: "Apr", monthIndex: 3 },
            { name: "Mei", shortName: "Mei", monthIndex: 4 },
            { name: "Juni", shortName: "Jun", monthIndex: 5 },
          ];

      return periodMonths.map((mObj, mIdx) => {
        const items: TrainingMaterial[] = [];

        // Ambil materi dari API jadwal jika ada di bulan ini
        if (Array.isArray(apiSchedules)) {
          apiSchedules.forEach((sch) => {
            if (sch.session_date) {
              const d = new Date(sch.session_date);
              if (d.getMonth() === mObj.monthIndex) {
                const note = sch.notes?.trim();
                if (note && !items.some((it) => it.title.toLowerCase() === note.toLowerCase())) {
                  items.push({
                    id: `api-${sch.id}`,
                    title: note,
                    dayName: DAY_NAMES[d.getDay()],
                    dateStr: `${d.getDate()} ${mObj.shortName}`,
                  });
                }
              }
            }
          });
        }

        // Ambil kurikulum materi yang teralokasi di bulan ini
        const baseIndex = (mIdx * 2) % DEFAULT_MATERIALS.length;
        const defaultPair = [
          DEFAULT_MATERIALS[baseIndex],
          DEFAULT_MATERIALS[(baseIndex + 1) % DEFAULT_MATERIALS.length],
        ];

        defaultPair.forEach((defItem) => {
          if (!items.some((it) => it.title.toLowerCase() === defItem.title.toLowerCase())) {
            const targetDay = defItem.dayName === "Sabtu" ? 6 : 3;
            const dayNum = findDayInWeekRange(currentYear, mObj.monthIndex, 1, 7, targetDay);
            items.push({
              ...defItem,
              dateStr: `${dayNum} ${mObj.shortName}`,
            });
          }
        });

        const lastDay = new Date(currentYear, mObj.monthIndex + 1, 0).getDate();
        const dateLabel = `1 - ${lastDay} ${mObj.shortName}`;

        return {
          id: `all-month-${mObj.name}`,
          title: `Bulan ${mObj.name}`,
          dateLabel,
          items,
        };
      }).filter((g) => g.items.length > 0);
    }

    // -----------------------------------------------------------------------
    // 2. MODE MINGGUAN: Materi dalam rentang 7 hari aktif
    // -----------------------------------------------------------------------
    if (filterScope === "weekly") {
      const startIso = formatToIsoDate(currentWeekMonday);
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      const endIso = formatToIsoDate(endOfWeek);

      const itemsInWeek: TrainingMaterial[] = [];

      // API schedules matching this week
      if (Array.isArray(apiSchedules)) {
        apiSchedules.forEach((sch) => {
          const sDate = sch.session_date;
          const note = sch.notes?.trim();
          if (sDate >= startIso && sDate <= endIso && note) {
            const d = new Date(sDate);
            const dayName = DAY_NAMES[d.getDay()] || "Latihan";
            itemsInWeek.push({
              id: `api-${sch.id}`,
              title: note,
              dayName,
              dateStr: `${d.getDate()} ${MONTH_SHORT_NAMES[d.getMonth()]}`,
            });
          }
        });
      }

      // Default curriculum for this week slot
      const weekSlot = Math.floor((currentWeekMonday.getDate() - 1) / 7) % 4;
      const weekDefaults = DEFAULT_MATERIALS.filter((m) => m.weekIndex === weekSlot);
      weekDefaults.forEach((item) => {
        if (!itemsInWeek.some((m) => m.title.toLowerCase() === item.title.toLowerCase())) {
          const offset = item.dayName === "Sabtu" ? 5 : 2; // Rabu +2, Sabtu +5
          const itemDate = new Date(currentWeekMonday);
          itemDate.setDate(currentWeekMonday.getDate() + offset);
          itemsInWeek.push({
            ...item,
            dateStr: `${itemDate.getDate()} ${MONTH_SHORT_NAMES[itemDate.getMonth()]}`,
          });
        }
      });

      if (itemsInWeek.length === 0) return [];

      return [
        {
          id: `week-${startIso}`,
          title: weekRangeTitle,
          items: itemsInWeek,
        },
      ];
    }

    // -----------------------------------------------------------------------
    // 3. MODE BULANAN: Materi per minggu dalam 1 bulan
    // -----------------------------------------------------------------------
    const selectedYear = currentMonthDate.getFullYear();
    const selectedMonth = currentMonthDate.getMonth();
    const shortMonth = MONTH_SHORT_NAMES[selectedMonth];
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

    const weekDefs = [
      { index: 0, title: "Minggu 1", dateRange: `1 - 7 ${shortMonth}` },
      { index: 1, title: "Minggu 2", dateRange: `8 - 14 ${shortMonth}` },
      { index: 2, title: "Minggu 3", dateRange: `15 - 21 ${shortMonth}` },
      { index: 3, title: "Minggu 4", dateRange: `22 - ${daysInMonth} ${shortMonth}` },
    ];

    return weekDefs.map((wDef) => {
      const items: TrainingMaterial[] = [];
      const startDay = wDef.index * 7 + 1;
      const endDay = wDef.index === 3 ? daysInMonth : (wDef.index + 1) * 7;

      // Check API schedules
      if (Array.isArray(apiSchedules)) {
        apiSchedules.forEach((sch) => {
          if (sch.session_date) {
            const d = new Date(sch.session_date);
            if (d.getFullYear() === selectedYear && d.getMonth() === selectedMonth) {
              const dayNum = d.getDate();
              const weekIndex = Math.min(Math.floor((dayNum - 1) / 7), 3);
              if (weekIndex === wDef.index) {
                const note = sch.notes?.trim();
                if (note && !items.some((m) => m.title.toLowerCase() === note.toLowerCase())) {
                  items.push({
                    id: `api-${sch.id}`,
                    title: note,
                    dayName: DAY_NAMES[d.getDay()],
                    dateStr: `${d.getDate()} ${shortMonth}`,
                  });
                }
              }
            }
          }
        });
      }

      // Add default materials for this week
      const defaults = DEFAULT_MATERIALS.filter((m) => m.weekIndex === wDef.index);
      defaults.forEach((defItem) => {
        if (!items.some((m) => m.title.toLowerCase() === defItem.title.toLowerCase())) {
          const targetDay = defItem.dayName === "Sabtu" ? 6 : 3;
          const dayNum = findDayInWeekRange(selectedYear, selectedMonth, startDay, endDay, targetDay);
          items.push({
            ...defItem,
            dateStr: `${dayNum} ${shortMonth}`,
          });
        }
      });

      return {
        id: `month-week-${wDef.index}`,
        title: wDef.title,
        dateLabel: wDef.dateRange,
        items,
      };
    }).filter((g) => g.items.length > 0);
  }, [filterScope, currentWeekMonday, currentMonthDate, apiSchedules, weekRangeTitle]);

  // Total count
  const totalCount = useMemo(() => {
    return groupedSections.reduce((acc, g) => acc + g.items.length, 0);
  }, [groupedSections]);

  if (selectedMaterial) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
        {/* HEADER UTAMA DETAIL MATERI */}
        <div className="bg-white px-4 sm:px-5 pt-5 pb-3.5 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1 max-w-lg mx-auto w-full">
            <button
              onClick={() => setSelectedMaterial(null)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight whitespace-nowrap">
                Detail Materi Latihan
              </h1>
            </div>
          </div>
        </div>

        {/* DETAIL CONTENT (UI SAMA PERSIS DENGAN SISWA) */}
        <MateriDetailView
          session={{
            id: selectedMaterial.id,
            materi: selectedMaterial.title,
            dayName: selectedMaterial.dayName ? selectedMaterial.dayName.replace(/^Hari\s+/i, "") : "Hari Latihan",
            fullDate: selectedMaterial.dateStr || "Sesi Reguler",
            time: "15:30 - 17:30 WIB",
            location: "Lapangan Utama SSB Binna Banua",
            coach: "Coach SSB",
            ku: "KU-15 & KU-17",
          }}
          material={materialDetail}
          isLoading={isMaterialLoading}
        />

        <MobileDock />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* HEADER UTAMA */}
      <div className="bg-white px-4 sm:px-5 pt-5 pb-3.5 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between gap-2 max-w-lg mx-auto w-full">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1">
            <button
              onClick={() => router.push("/pelatih/dashboard")}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
                Materi Latihan
              </h1>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                Silabus Sesi SSB
              </p>
            </div>
          </div>

          {/* DROPDOWN FILTERING (Semua, Mingguan, Bulanan) */}
          <div className="relative flex-shrink-0" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="flex items-center space-x-1.5 px-3 py-1.5 sm:py-2 rounded-2xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap bg-sky-50 hover:bg-sky-100/80 text-sky-600 border-sky-100"
              aria-label="Pilih Mode Filter"
            >
              {filterScope === "all" ? (
                <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
              ) : filterScope === "weekly" ? (
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
              ) : (
                <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 flex-shrink-0" />
              )}
              <span className="whitespace-nowrap font-bold">
                {currentScopeLabel}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-sky-600 transition-transform duration-200 flex-shrink-0 ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-50">
                  Filter Materi
                </div>

                <button
                  onClick={() => {
                    setFilterScope("all");
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "all"
                      ? "text-sky-600 font-bold bg-sky-50/50"
                      : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Layers className="w-4 h-4 text-sky-500" />
                    <div>
                      <span>Semua</span>
                      <span className="block text-[10px] text-slate-400 font-normal">
                        Seluruh materi kurikulum
                      </span>
                    </div>
                  </div>
                  {filterScope === "all" && <Check className="w-4 h-4 text-sky-600" />}
                </button>

                <button
                  onClick={() => {
                    setFilterScope("weekly");
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "weekly"
                      ? "text-sky-600 font-bold bg-sky-50/50"
                      : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Calendar className="w-4 h-4 text-sky-500" />
                    <div>
                      <span>Mingguan</span>
                      <span className="block text-[10px] text-slate-400 font-normal">
                        Per rentang 7 hari
                      </span>
                    </div>
                  </div>
                  {filterScope === "weekly" && <Check className="w-4 h-4 text-sky-600" />}
                </button>

                <button
                  onClick={() => {
                    setFilterScope("monthly");
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                    filterScope === "monthly"
                      ? "text-sky-600 font-bold bg-sky-50/50"
                      : "text-slate-700 font-medium"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <CalendarDays className="w-4 h-4 text-sky-500" />
                    <div>
                      <span>Bulanan</span>
                      <span className="block text-[10px] text-slate-400 font-normal">
                        Materi dalam satu bulan
                      </span>
                    </div>
                  </div>
                  {filterScope === "monthly" && <Check className="w-4 h-4 text-sky-600" />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BODY CONTENT */}
      <div className="p-4 sm:p-5 max-w-lg mx-auto w-full space-y-4">
        {/* NAVIGASI RENTANG WAKTU (HANYA MUNCUL DI MODE MINGGUAN & BULANAN) */}
        {filterScope !== "all" && (
          <div className="bg-white border border-slate-100 rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-2xs flex items-center justify-between">
            <button
              onClick={filterScope === "weekly" ? handlePrevWeek : handlePrevMonth}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
              aria-label="Periode Sebelumnya"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="text-center">
              <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider block">
                {filterScope === "weekly" ? "Rentang Minggu" : "Periode Bulan"}
              </span>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight mt-0.5">
                {filterScope === "weekly" ? weekRangeTitle : monthTitle}
              </h2>
            </div>

            <button
              onClick={filterScope === "weekly" ? handleNextWeek : handleNextMonth}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
              aria-label="Periode Berikutnya"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* LIST MATERI */}
        <div className="space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-2 px-1">
            <h3 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
              Daftar Judul Materi ({currentScopeLabel})
            </h3>
            <span className="bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0">
              {totalCount} Materi
            </span>
          </div>

          {groupedSections.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
                <BookOpen className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Tidak Ada Materi</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Tidak ada agenda materi latihan pada filter yang dipilih.
                </p>
              </div>
            </div>
          ) : (
            groupedSections.map((group, groupIdx) => (
              <div key={group.id} className="space-y-2.5">
                {/* PENANDA KATEGORI (KIRI: JUDUL + TANGGAL/HARI, KANAN: GARIS PEMBATAS) */}
                {filterScope !== "weekly" && (
                  <div
                    className={`flex items-center gap-2.5 ${
                      groupIdx === 0 ? "pt-1 pb-1" : "pt-4 pb-1"
                    } px-0.5`}
                  >
                    <div className="w-1.5 h-3.5 bg-sky-500 rounded-full flex-shrink-0" />
                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-800">
                        {group.title}
                      </span>
                      {group.dateLabel && (
                        <span className="text-[11px] font-medium text-slate-500">
                          ({group.dateLabel})
                        </span>
                      )}
                    </div>
                    <div className="h-px bg-slate-200/80 flex-1 min-w-[20px]" />
                  </div>
                )}

                {/* DAFTAR CARD (HARI BERADA DI DALAM CARD) */}
                <div className="space-y-2.5">
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedMaterial(item)}
                      className="bg-white border border-slate-100 hover:border-sky-300 active:border-sky-500 active:ring-2 active:ring-sky-100 active:bg-sky-50/25 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:shadow-xs active:scale-[0.99] transition-all cursor-pointer group flex items-start space-x-3.5 select-none"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 group-hover:bg-sky-100/80 group-active:scale-105 transition-all mt-0.5">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        {item.dayName && (
                          <div className="mb-1">
                            <span className="inline-flex items-center text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-100 px-2 py-0.5 rounded-md">
                              {item.dayName.replace(/^Hari\s+/i, "")}{item.dateStr ? `, ${item.dateStr}` : ""}
                            </span>
                          </div>
                        )}
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-slate-900 group-active:text-sky-700 leading-snug transition-colors">
                          {item.title}
                        </h4>
                      </div>
                      <div className="flex-shrink-0 self-center">
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-colors" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* BILAH NAVIGASI RESMI */}
      <MobileDock />
    </div>
  );
}
