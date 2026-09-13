"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  useCoachProfile,
  useCoachSquads,
  formatKelompokUsia,
} from "@/lib/api/coach/use-coach";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useEmployeeSessionFilters, useEmployeeSquads, useEmployeeSessions } from "@/lib/api/employee/use-employee";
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
  Sparkles,
  Users,
  Trophy,
  Flame,
  ShieldCheck,
  Clock,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { type SquadItem } from "@/lib/api/coach/coach-attendance.types";

export type FilterScope = "all" | "weekly" | "monthly";

export interface TrainingMaterial {
  id: string;
  title: string;
  dayName?: string;
  dateStr?: string;
  weekIndex?: number; // 0, 1, 2, 3
  session?: any;
  time?: string;
  location?: string;
  coach?: string;
  ku?: string;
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

function isApiId(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  const normalized = String(value).trim();
  return /^\d+$/.test(normalized) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalized) ||
    /^[0-9a-f]{32}$/i.test(normalized) ||
    /^[0-9A-HJKMNP-TV-Z]{26}$/i.test(normalized);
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



const getTeamBadgeDetails = () => ({
  icon: Users,
  iconBg: "bg-[#0D47A1] text-white",
});

function formatTeamCardName(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\bteam\b/gi, "Tim")
    .split(" ")
    .map((word) => {
      if (/^u[- ]?\d+$/i.test(word)) return word.replace(/^u/i, "U");
      return word ? `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}` : word;
    })
    .join(" ");
}

export default function CoachMateriPage() {
  const router = useRouter();

  const user = usePwaUserStore((state) => state.user);

  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const { data: coachProfile } = useCoachProfile({ enabled: !isStaff });
  const currentCoachName = coachProfile?.full_name || coachProfile?.name || "";

  const { data: apiSquads } = useCoachSquads({ enabled: !isStaff });

  // Metadata filter employee hanya dipakai saat actor aktif memang employee.
  // Coach memakai data skuad dan sesi dari endpoint coach agar tidak mengirim
  // request employee yang ditolak API sebagai INVALID_ACTOR_CONTEXT.
  const { data: rawSessionFilters } = useEmployeeSessionFilters(
    undefined,
    { enabled: isStaff }
  );
  const { data: employeeSquads = [] } = useEmployeeSquads(undefined, { enabled: isStaff });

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
      apiClasses.forEach((ageClass: any) => {
        const rawName =
          ageClass?.name ||
          ageClass?.title ||
          ageClass?.code ||
          (ageClass?.age ? `U ${ageClass.age}` : "");
        if (ageClass?.id && rawName) {
          map.set(
            String(ageClass.id),
            formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ")
          );
        }
      });
    }

    return map;
  }, [rawSessionFilters]);

  const dynamicKuOptions = useMemo(() => {
    const options: { id?: string | number; label: string; value: string }[] = [
      { label: "Semua", value: "ALL", id: undefined },
    ];
    const seen = new Set<string>();
    const apiClasses =
      rawSessionFilters?.age_classes ||
      rawSessionFilters?.data?.age_classes ||
      rawSessionFilters?.age_groups ||
      rawSessionFilters?.data?.age_groups ||
      rawSessionFilters?.classes ||
      rawSessionFilters?.data?.classes;

    if (Array.isArray(apiClasses) && apiClasses.length > 0) {
      apiClasses.forEach((ageClass: any) => {
        const rawName =
          ageClass?.name ||
          ageClass?.title ||
          ageClass?.code ||
          (ageClass?.age ? `U ${ageClass.age}` : `ID-${ageClass?.id}`);
        const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
        if (formatted && !seen.has(formatted)) {
          seen.add(formatted);
          options.push({ id: ageClass?.id, label: formatted, value: formatted });
        }
      });
      return options;
    }

    const squadsSource = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : apiSquads;

    if (Array.isArray(squadsSource)) {
      squadsSource.forEach((squad: any) => {
        const ageClassId = squad?.age_class_id || squad?.age_class?.id;
        const rawName =
          (ageClassId ? ageClassMap.get(String(ageClassId)) : undefined) ||
          squad?.age_class?.name ||
          squad?.age_class?.code ||
          squad?.age_class_name ||
          (typeof squad?.age_class === "string" ? squad.age_class : null) ||
          squad?.age_group ||
          squad?.age_category ||
          squad?.ku;
        if (rawName) {
          const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
          if (formatted && !seen.has(formatted)) {
            seen.add(formatted);
            options.push({ id: ageClassId, label: formatted, value: formatted });
          }
        }
      });
    }

    return options;
  }, [isStaff, employeeSquads, rawSessionFilters, apiSquads, ageClassMap]);

  const availableSquads: SquadItem[] = useMemo(() => {
    const rawList = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : apiSquads;

    if (!Array.isArray(rawList) || rawList.length === 0) return [];

    return rawList.map((squad: any, index: number) => {
      const ageClassId = String(squad?.age_class_id || squad?.age_class?.id || "").trim();
      let ku = ageClassId ? ageClassMap.get(ageClassId) : undefined;

      if (!ku) {
        const rawKu =
          squad?.age_class?.name ||
          squad?.age_class?.code ||
          squad?.age_class_name ||
          (typeof squad?.age_class === "string" ? squad.age_class : null) ||
          squad?.age_group ||
          squad?.age_category ||
          squad?.ku;
        if (rawKu) ku = formatKelompokUsia(String(rawKu)).replace(/^U-?/i, "U ");
      }

      if (!ku && squad?.name) {
        const match = String(squad.name).match(/U[- ]?(\d+)/i);
        if (match) ku = `U ${match[1]}`;
      }

      const teamName =
        squad?.name ||
        squad?.team_name ||
        (ku ? `${ku} (Tim ${index + 1})` : `Tim ${index + 1}`);
      const coachName =
        squad?.coach?.full_name ||
        squad?.coach?.name ||
        squad?.coach_name ||
        squad?.head_coach ||
        squad?.instructor ||
        "";

      return {
        id: String(squad.id || `sq-${index}`),
        ku: ku || "",
        ageClassId: ageClassId || undefined,
        age_class_id: ageClassId || undefined,
        teamName,
        shortName: squad?.short_name || teamName,
        name: squad?.name || teamName,
        ageCategory:
          squad?.age_category ||
          squad?.age_class?.description ||
          squad?.description ||
          (ku ? `Kelompok Usia ${ku}` : ""),
        schedule: squad?.schedule || squad?.training_schedule || squad?.days_schedule || "",
        field: squad?.field || squad?.location || "",
        headCoach: coachName,
        students: Array.isArray(squad?.students) ? squad.students : [],
      };
    });
  }, [isStaff, rawSessionFilters, apiSquads, ageClassMap]);

  const [selectedSquadId, setSelectedSquadId] = useState<string>("");
  const [selectedAgeClassId, setSelectedAgeClassId] = useState<string | number | undefined>(undefined);
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [kuFilter, setKuFilter] = useState<string>("ALL");
  const [modalSearch, setModalSearch] = useState("");

  useEffect(() => {
    if (isStaff && availableSquads.length > 0 && !selectedSquadId) {
      const firstSquad = availableSquads[0];
      setSelectedSquadId(firstSquad.id);
      if (firstSquad.ageClassId) setSelectedAgeClassId(firstSquad.ageClassId);
    }
  }, [availableSquads, isStaff, selectedSquadId]);

  const apiQueryParams = useMemo(() => {
    const params: Record<string, string | number> = {};
    let resolvedAgeClassId = selectedAgeClassId;

    if (!resolvedAgeClassId && kuFilter && kuFilter !== "ALL") {
      const selectedOption = dynamicKuOptions.find(
        (option) =>
          option.value.toLowerCase() === kuFilter.toLowerCase() ||
          option.label.toLowerCase() === kuFilter.toLowerCase()
      );
      if (selectedOption?.id) resolvedAgeClassId = selectedOption.id;
    }

    let resolvedSquadId: string | number | undefined;
    if (selectedSquadId && selectedSquadId !== "ALL" && selectedSquadId !== "u12-utama") {
      const selectedSquad = availableSquads.find(
        (squad) => String(squad.id) === String(selectedSquadId)
      );
      if (selectedSquad && isApiId(selectedSquad.id)) {
        resolvedSquadId = selectedSquad.id;
        if (!resolvedAgeClassId && selectedSquad.ageClassId) {
          resolvedAgeClassId = selectedSquad.ageClassId;
        }
      } else if (isApiId(selectedSquadId)) {
        resolvedSquadId = selectedSquadId;
      }
    }

    if (resolvedAgeClassId && isApiId(resolvedAgeClassId)) {
      params.age_class_id = resolvedAgeClassId;
    }
    if (resolvedSquadId && isApiId(resolvedSquadId)) {
      params.squad_id = resolvedSquadId;
    }

    return params;
  }, [availableSquads, dynamicKuOptions, kuFilter, selectedAgeClassId, selectedSquadId]);

  // Gunakan endpoint dan parameter sesi yang sama dengan halaman Jadwal Latihan.
  const {
    data: apiSchedulesData,
    isLoading: isSchedulesLoading,
    refetch: refetchSchedules,
  } = useCoachSchedules(apiQueryParams, { enabled: !isStaff });
  const { data: empSessionsData } = useEmployeeSessions(apiQueryParams, { enabled: isStaff });

  // Unpack array sesi jika dibungkus dalam data, sessions, schedules, dll.
  const rawSessionsList = useMemo<any[]>(() => {
    const sources = [apiSchedulesData, empSessionsData, rawSessionFilters];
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
    return [];
  }, [apiSchedulesData, empSessionsData, rawSessionFilters]);

  const squadMap = useMemo(() => {
    const map = new Map<string, any>();
    if (Array.isArray(apiSquads)) {
      apiSquads.forEach((sq: any) => {
        if (sq.id != null) map.set(String(sq.id), sq);
      });
    }
    return map;
  }, [apiSquads]);

  const coachPrimarySquad = useMemo(() => {
    if (Array.isArray(apiSquads) && apiSquads.length > 0) {
      const first = apiSquads[0];
      const validKu = (val: any) => {
        if (!val || typeof val !== "string") return "";
        if (/^[a-z0-9_-]+_[0-9]+/i.test(val) || val.startsWith("tim_")) return "";
        return formatKelompokUsia(val);
      };
      const rawKu =
        validKu(first.age_group) ||
        validKu(first.kelompok_usia) ||
        validKu(first.age_class) ||
        validKu(coachProfile?.kelompok_usia) ||
        "";
      const ku = rawKu || "";
      const title = first.name || (ku ? `Kelas ${ku}` : "Skuad Binaan");
      return { ku, title, squad: first };
    }
    if (coachProfile?.kelompok_usia) {
      const ku = formatKelompokUsia(String(coachProfile.kelompok_usia));
      return { ku, title: `Kelas ${ku}`, squad: null };
    }
    return null;
  }, [apiSquads, coachProfile?.kelompok_usia]);

  const resolveSquadName = (sch: any) => {
    if (!sch) return null;
    const squadId = sch.squad_id != null ? String(sch.squad_id) : null;

    // Ambil objek skuad dari relasi sesi atau dari daftar skuad pelatih (squadMap)
    let matchedSquad = sch.squad || (squadId ? squadMap.get(squadId) : null);
    if (!matchedSquad && Array.isArray(apiSquads) && apiSquads.length > 0 && squadId) {
      matchedSquad = apiSquads.find((sq: any) => String(sq.id) === squadId);
    }

    // Helper validasi kelompok usia murni (misal: "U-12", "12", "KU-10")
    const extractValidKu = (val: any): string | null => {
      if (!val || typeof val !== "string") return null;
      if (/^[a-z0-9_-]+_[0-9]+/i.test(val) || val.toLowerCase().startsWith("tim_")) return null;
      const formatted = formatKelompokUsia(val);
      return formatted || null;
    };

    // Helper membersihkan nama skuad/tim dari kemungkinan slug database
    const cleanSquadName = (val: any): string | null => {
      if (!val || typeof val !== "string") return null;
      let trimmed = val.trim();
      if (/^tim_([a-z]+)_[0-9]+/i.test(trimmed)) {
        const match = trimmed.match(/^tim_([a-z]+)/i);
        if (match && match[1]) {
          trimmed = `Tim ${match[1].charAt(0).toUpperCase() + match[1].slice(1)}`;
        }
      }
      return trimmed || null;
    };

    // 1. Ambil Kelompok Usia (Prioritas: squad.age_group, sch.age_group, dst)
    const directKu =
      extractValidKu(matchedSquad?.age_group) ||
      extractValidKu(sch.squad?.age_group) ||
      extractValidKu(sch.age_group) ||
      extractValidKu(matchedSquad?.kelompok_usia) ||
      extractValidKu(matchedSquad?.age_category) ||
      extractValidKu(sch.kelompok_usia) ||
      extractValidKu(sch.batch?.name) ||
      extractValidKu(sch.batch_name) ||
      extractValidKu(coachProfile?.kelompok_usia);

    // 2. Ambil Nama Tim / Skuad (Prioritas: squad.name)
    const rawSquadTitle =
      matchedSquad?.name ||
      matchedSquad?.nama ||
      matchedSquad?.title ||
      sch.squad?.name ||
      sch.squad_name ||
      null;

    const squadTitle = cleanSquadName(rawSquadTitle);

    // 3. Format hasil tampilan
    if (directKu && squadTitle) {
      if (!squadTitle.toLowerCase().includes(directKu.toLowerCase())) {
        return `${directKu} (${squadTitle})`;
      }
      return squadTitle;
    }

    if (directKu) {
      return directKu;
    }

    if (squadTitle) {
      return squadTitle;
    }

    if (coachPrimarySquad) {
      return coachPrimarySquad.title;
    }

    if (squadId) {
      return `Skuad #${squadId}`;
    }

    return null;
  };

  // Judul Skuad yang ditampilkan pada Kartu Pelatih "Skuad Binaan Anda"
  const displayedCoachSquadTitle = useMemo(() => {
    // 1. Dari sesi pertama yang sedang aktif (via resolveSquadName)
    if (rawSessionsList && rawSessionsList.length > 0) {
      const resolved = resolveSquadName(rawSessionsList[0]);
      if (resolved) return resolved;
    }

    // 2. Dari coachPrimarySquad (jika API skuad memiliki data)
    if (coachPrimarySquad?.title) {
      return coachPrimarySquad.title;
    }

    // 3. Dari profil pelatih (kelompok usia)
    if (coachProfile?.kelompok_usia) {
      const ku = formatKelompokUsia(String(coachProfile.kelompok_usia));
      return `Kelas ${ku}`;
    }

    return "Skuad Binaan";
  }, [rawSessionsList, resolveSquadName, coachPrimarySquad, coachProfile]);

  // Skuad aktif (dari data API)
  const currentSquad = useMemo<SquadItem | null>(() => {
    if (availableSquads.length > 0) {
      return availableSquads.find((squad) => squad.id === selectedSquadId) || availableSquads[0];
    }
    return null;
  }, [availableSquads, selectedSquadId]);

  useEffect(() => {
    if (isSquadModalOpen) {
      setKuFilter(currentSquad?.ku || "ALL");
      setModalSearch("");
    }
  }, [isSquadModalOpen, currentSquad?.ku]);

  const modalFilteredSquads = useMemo(() => {
    return availableSquads.filter((sq) => {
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
      const matchKu = kuFilter === "ALL" ? true : matchAgeClassId || matchKuName;
      const q = modalSearch.toLowerCase().trim();
      const matchSearch =
        q === "" ||
        sq.name.toLowerCase().includes(q) ||
        sq.shortName.toLowerCase().includes(q) ||
        sq.teamName.toLowerCase().includes(q) ||
        sq.ku.toLowerCase().includes(q) ||
        sq.headCoach.toLowerCase().includes(q);
      return matchKu && matchSearch;
    });
  }, [availableSquads, kuFilter, modalSearch, selectedAgeClassId]);

  const handleSelectSquad = (squad: SquadItem) => {
    setSelectedSquadId(squad.id);
    setSelectedAgeClassId(squad.ageClassId);
    setIsSquadModalOpen(false);
    toast.info(`Memuat silabus: ${squad.shortName}`, {
      description: `Materi latihan untuk ${squad.name}`,
      duration: 1800,
    });
  };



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

  // Transformasi sesi backend ke format TrainingMaterial
  const allApiMaterials = useMemo<TrainingMaterial[]>(() => {
    if (!rawSessionsList || rawSessionsList.length === 0) return [];

    const mapped = rawSessionsList
      .filter((sch: any) => {
        if (!isStaff) return true;
        if (kuFilter === "ALL") return true;
        const schKu = sch.batch?.name || sch.batch_name || sch.ku || sch.age_group || "";
        return !currentSquad?.ku || schKu.toLowerCase().includes(currentSquad.ku.toLowerCase()) || !schKu;
      })
      .map((sch: any) => {
        const rawDate = sch.session_date || sch.date || sch.tanggal;
        let d = new Date();
        if (rawDate) {
          const parsed = new Date(rawDate);
          if (!isNaN(parsed.getTime())) {
            d = parsed;
          }
        }

        const cleanTitle = (val: any) => {
          if (typeof val !== "string") return null;
          const cleaned = val.replace(/<[^>]*>/g, "").trim();
          return cleaned && cleaned !== "-" ? cleaned : null;
        };

        const nested =
          sch.training_material ||
          sch.material ||
          sch.materi_detail ||
          sch.module ||
          sch.syllabus;

        const rawTitle =
          cleanTitle(sch.training_focus) ||
          cleanTitle(sch.trainingFocus) ||
          cleanTitle(sch.focus) ||
          cleanTitle(nested?.training_focus) ||
          cleanTitle(nested?.title) ||
          cleanTitle(nested?.name) ||
          cleanTitle(nested?.topic) ||
          cleanTitle(sch.topic) ||
          cleanTitle(sch.materi) ||
          cleanTitle(sch.materi_latihan) ||
          cleanTitle(sch.material_title) ||
          cleanTitle(sch.title) ||
          cleanTitle(sch.notes) ||
          cleanTitle(sch.description) ||
          "Sesi Latihan";

        const dayName = DAY_NAMES[d.getDay()] || "Latihan";
        const dateStr = `${d.getDate()} ${MONTH_SHORT_NAMES[d.getMonth()]}`;

        const time =
          sch.start_time && sch.end_time
            ? `${sch.start_time} - ${sch.end_time}`
            : typeof sch.time === "string"
            ? sch.time
            : undefined;

        const location =
          typeof sch.location === "string"
            ? sch.location
            : sch.location?.name || sch.field || sch.venue;

        const coach =
          sch.coach_profile?.full_name ||
          sch.coach_profile?.name ||
          sch.coach_profile?.coach_name ||
          sch.coach_profile?.employee?.full_name ||
          sch.coach_profile?.user?.name ||
          sch.coach?.name ||
          sch.coach?.full_name ||
          sch.coach_name ||
          "Belum ditentukan";

        const ku =
          resolveSquadName(sch) ||
          sch.batch?.name ||
          sch.batch_name ||
          sch.squad?.name ||
          sch.age_group ||
          (coachPrimarySquad ? coachPrimarySquad.title : undefined);

        return {
          id: String(sch.id),
          title: rawTitle,
          dayName,
          dateStr,
          session: sch,
          time,
          location,
          coach,
          ku,
        };
      });

    // Urutkan materi dari tanggal paling awal / hari ini ke depan (Ascending)
    return mapped.sort((a, b) => {
      const da = new Date(a.session?.session_date || a.session?.date || 0).getTime();
      const db = new Date(b.session?.session_date || b.session?.date || 0).getTime();
      return da - db;
    });
  }, [rawSessionsList, isStaff, kuFilter, currentSquad?.ku, currentCoachName, coachProfile, resolveSquadName, coachPrimarySquad]);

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

  // Grouping materi 100% dari API
  const groupedSections = useMemo<MaterialGroup[]>(() => {
    if (allApiMaterials.length === 0) return [];

    // -----------------------------------------------------------------------
    // 1. MODE MINGGUAN: Materi dalam rentang 7 hari aktif
    // -----------------------------------------------------------------------
    if (filterScope === "weekly") {
      const startIso = formatToIsoDate(currentWeekMonday);
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      const endIso = formatToIsoDate(endOfWeek);

      const itemsInWeek = allApiMaterials
        .filter((m) => {
          const sDate = m.session?.session_date || m.session?.date;
          if (!sDate) return false;
          const d = new Date(sDate);
          const iso = formatToIsoDate(d);
          return iso >= startIso && iso <= endIso;
        })
        .sort((a, b) => {
          const da = new Date(a.session?.session_date || a.session?.date || 0).getTime();
          const db = new Date(b.session?.session_date || b.session?.date || 0).getTime();
          return da - db;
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
    // 2. MODE BULANAN: Materi per minggu dalam 1 bulan terpilih
    // -----------------------------------------------------------------------
    if (filterScope === "monthly") {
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

      return weekDefs
        .map((wDef) => {
          const items = allApiMaterials
            .filter((m) => {
              const sDate = m.session?.session_date || m.session?.date;
              if (!sDate) return false;
              const d = new Date(sDate);
              if (d.getFullYear() !== selectedYear || d.getMonth() !== selectedMonth) return false;
              const dayNum = d.getDate();
              const weekIndex = Math.min(Math.floor((dayNum - 1) / 7), 3);
              return weekIndex === wDef.index;
            })
            .sort((a, b) => {
              const da = new Date(a.session?.session_date || a.session?.date || 0).getTime();
              const db = new Date(b.session?.session_date || b.session?.date || 0).getTime();
              return da - db;
            });

          return {
            id: `month-week-${wDef.index}`,
            title: wDef.title,
            dateLabel: wDef.dateRange,
            items,
          };
        })
        .filter((g) => g.items.length > 0);
    }

    // -----------------------------------------------------------------------
    // 3. MODE SEMUA: Kelompokkan semua sesi API berdasarkan bulan
    // Urutkan dari bulan berjalan (bulan ini / hari ini) ke depan (Ascending)
    // -----------------------------------------------------------------------
    const monthMap = new Map<string, { title: string; dateLabel: string; items: TrainingMaterial[]; sortKey: number }>();

    allApiMaterials.forEach((item) => {
      const sDate = item.session?.session_date || item.session?.date;
      const d = sDate ? new Date(sDate) : new Date();
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${m}`;
      const sortKey = y * 100 + m;

      if (!monthMap.has(key)) {
        const lastDay = new Date(y, m + 1, 0).getDate();
        monthMap.set(key, {
          title: `Bulan ${MONTH_NAMES[m]} ${y}`,
          dateLabel: `1 - ${lastDay} ${MONTH_SHORT_NAMES[m]}`,
          items: [],
          sortKey,
        });
      }
      monthMap.get(key)!.items.push(item);
    });

    const now = new Date();
    const currentMonthKey = now.getFullYear() * 100 + now.getMonth();

    return Array.from(monthMap.values())
      .sort((a, b) => {
        // Bulan ini dan bulan-bulan berikutnya (>= currentMonthKey) tampil pertama secara urut dari yang terdekat
        const aIsUpcoming = a.sortKey >= currentMonthKey;
        const bIsUpcoming = b.sortKey >= currentMonthKey;
        if (aIsUpcoming && bIsUpcoming) return a.sortKey - b.sortKey;
        if (aIsUpcoming && !bIsUpcoming) return -1;
        if (!aIsUpcoming && bIsUpcoming) return 1;
        // Riwayat masa lampau (< currentMonthKey) tampil setelahnya
        return a.sortKey - b.sortKey;
      })
      .map((g) => ({
        id: `all-month-${g.sortKey}`,
        title: g.title,
        dateLabel: g.dateLabel,
        items: g.items.sort((a, b) => {
          const da = new Date(a.session?.session_date || a.session?.date || 0).getTime();
          const db = new Date(b.session?.session_date || b.session?.date || 0).getTime();
          return da - db;
        }),
      }));
  }, [allApiMaterials, filterScope, currentWeekMonday, currentMonthDate, weekRangeTitle]);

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
            time:
              selectedMaterial.time ||
              (selectedMaterial.session?.start_time && selectedMaterial.session?.end_time
                ? `${selectedMaterial.session.start_time} - ${selectedMaterial.session.end_time}`
                : "-"),
            location:
              selectedMaterial.location ||
              selectedMaterial.session?.location ||
              selectedMaterial.session?.field ||
              "-",
            coach:
              selectedMaterial.coach ||
              selectedMaterial.session?.coach_profile?.full_name ||
              selectedMaterial.session?.coach_profile?.name ||
              selectedMaterial.session?.coach_profile?.coach_name ||
              selectedMaterial.session?.coach_profile?.employee?.full_name ||
              selectedMaterial.session?.coach?.name ||
              "Belum ditentukan",
            ku:
              selectedMaterial.ku ||
              resolveSquadName(selectedMaterial.session) ||
              selectedMaterial.session?.batch?.name ||
              selectedMaterial.session?.squad?.name ||
              displayedCoachSquadTitle,
            training_focus_description:
              selectedMaterial.session?.training_focus_description ||
              selectedMaterial.session?.trainingFocusDescription ||
              (selectedMaterial as any).training_focus_description,
            session: selectedMaterial.session,
          }}
          material={materialDetail}
          isLoading={isMaterialLoading}
        />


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

      {/* SQUAD SELECTOR CARD (COACH & STAFF) */}
      <div className="bg-white border-b border-slate-100 px-4 sm:px-5 py-2.5 shadow-2xs">
        <div className="max-w-lg mx-auto w-full">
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
                  <div className="flex items-center space-x-1.5 mb-1 flex-nowrap">
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-blue-100/80 border border-blue-200 text-[10px] font-bold text-[#0D47A1] whitespace-nowrap shrink-0">
                      <Sparkles className="w-3 h-3 text-blue-600 shrink-0" />
                      <span className="whitespace-nowrap">Akses Staff</span>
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
                            ({formatTeamCardName(currentSquad.teamName)})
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
                  {isSchedulesLoading ? (
                    <div className="h-4 w-32 bg-slate-200 animate-pulse rounded my-0.5" />
                  ) : (
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight truncate">
                      {displayedCoachSquadTitle}
                    </h3>
                  )}
                  <p className="text-[10px] text-slate-500 font-medium truncate">
                    Pelatih: <span className="text-slate-700 font-semibold">{currentCoachName || "Belum ditentukan"}</span>
                  </p>
                </div>

                <div className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-[10px] font-bold text-slate-600 shrink-0 shadow-2xs">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>Pelatih Skuad</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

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
            <div className="min-w-0">
              <h3 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                Silabus {displayedCoachSquadTitle || "Materi Sesi"}
              </h3>
              <p className="text-[10px] text-slate-500 font-medium">
                Filter: {currentScopeLabel} • Pelatih: {currentCoachName || "Belum ditentukan"}
              </p>
            </div>
            <span className="bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full flex-shrink-0">
              {totalCount} Materi
            </span>
          </div>

          {isSchedulesLoading ? (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto border border-sky-100 animate-pulse">
                <BookOpen className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Memuat Materi Sesi...</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Sedang mengambil data materi sesi latihan dari server...
                </p>
              </div>
            </div>
          ) : groupedSections.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
                <BookOpen className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Tidak Ada Materi Latihan</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Belum ada agenda materi sesi latihan yang ditemukan dari server untuk filter ini.
                </p>
                <button
                  type="button"
                  onClick={() => refetchSchedules()}
                  className="mt-3.5 inline-flex items-center space-x-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 rounded-xl border border-sky-200 transition-all cursor-pointer active:scale-95 shadow-2xs"
                >
                  <span>Segarkan Data API</span>
                </button>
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

      {/* ========================================================= */}
      {/* BOTTOM SHEET PEMILIHAN KELOMPOK USIA & TIM (SAMA DENGAN JADWAL) */}
      {/* ========================================================= */}
      {isStaff && isSquadModalOpen && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setIsSquadModalOpen(false)}
          />

          {/* Sheet Container: match max-w-md mobile view flush to bottom */}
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
                        ? "Pilih tim untuk melihat silabus materi seluruh kelompok usia"
                        : `Pilih skuad resmi di ${kuFilter} untuk melihat silabus materi`}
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

              {/* Filter Kelompok Usia Pills */}
              <div className="flex items-center border-b border-slate-100 px-5 py-2.5 bg-slate-50/70 gap-2 shrink-0 overflow-x-auto no-scrollbar">
                {dynamicKuOptions.map((option) => {
                  const isActive = kuFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setKuFilter(option.value);
                        setSelectedAgeClassId(option.id);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center space-x-1 shrink-0 ${
                        isActive
                          ? "bg-[#0D47A1] text-white shadow-xs ring-2 ring-blue-500/20"
                          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      {option.value === "ALL" ? (
                        <>
                          <Layers className="w-3 h-3 mr-1 opacity-80" />
                          <span>Semua</span>
                        </>
                      ) : (
                        <span>{option.label}</span>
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
                  const badgeInfo = getTeamBadgeDetails();
                  const TeamIcon = badgeInfo.icon;

                  return (
                    <button
                      key={squad.id}
                      type="button"
                      onClick={() => handleSelectSquad(squad)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3.5 relative overflow-hidden group ${
                        isSelected
                          ? "bg-blue-50/70 border-blue-500 shadow-sm ring-2 ring-blue-500/25"
                          : "bg-white border-slate-200/80 hover:border-blue-300 hover:bg-slate-50/70 hover:shadow-xs"
                      }`}
                    >
                      {/* Badge Themed Icon & Age */}
                      <div
                        className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center flex-shrink-0 shadow-2xs transition-transform group-hover:scale-105 ${
                          isSelected
                            ? "bg-[#0D47A1] text-white"
                            : badgeInfo.iconBg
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
                              {formatTeamCardName(squad.teamName || squad.name)}
                            </h4>
                          </div>

                          {isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded-full border border-slate-300 group-hover:border-blue-400 flex items-center justify-center flex-shrink-0" />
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

              {/* Sheet Footer (Flush to Bottom) */}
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



    </div>
  );
}
