/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, Sparkles, Users } from "lucide-react";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  useCoachProfile,
  useStaffOrCoachProfile,
  useCoachStudentLeaves,
  useCoachSquads,
  useCoachSquadAttendanceSummary,
  useCoachSessionAttendance,
  useCoachSquadStudents,
  formatKelompokUsia,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeStudentLeaves,
  useEmployeeSessions,
  useEmployeeLeaves,
  useEmployeeSquads,
  useEmployeeSessionFilters,
} from "@/lib/api/employee/use-employee";
import { useCoachInjuries } from "@/lib/api/injuries/use-injuries";
import { useNotificationUnreadCount } from "@/lib/api/notifications/use-notifications";
import { useTranslation } from "@/store/i18n-store";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import { SquadSelectionModal } from "@/app/pelatih/jadwal/_components/squad-selection-modal";
import { DashboardHeader } from "./_components/dashboard-header";
import { QuickActions } from "./_components/quick-actions";
import { DailySummary } from "./_components/daily-summary";
import { SchedulePreview } from "./_components/schedule-preview";
import { LeavePreview } from "./_components/leave-preview";
import { AnnouncementPreview } from "./_components/announcement-preview";
import { HomeBannerCarousel } from "@/components/features/student/home-banner-carousel";
import { MaterialSessionDetail } from "./_components/material-session-detail";
import {
  getCoachAgeGroups,
  getCoachTeamBadges,
  getDateRange,
  resolveDashboardName,
  unwrapRecords,
} from "./_utils/dashboard-helpers";
import type {
  DashboardLeave,
  DashboardProfile,
  DashboardRecord,
  DashboardSchedule,
} from "./_utils/types";
import {
  useUnreadInjuriesCount,
  useUnreadStudentLeavesCount,
  useUnreadEmployeeLeavesCount,
  markInjuriesAsSeen,
  markStudentLeavesAsSeen,
} from "@/lib/utils/coach-notification-tracker";
import {
  getAttendanceRecordMap,
  loadSavedAttendance,
} from "@/lib/api/coach/coach-attendance.utils";

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function formatToIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function unpackSchedules(raw: unknown): DashboardSchedule[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as DashboardSchedule[];
  const obj = raw as any;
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
  return [];
}

function getSessionIsoDate(s: any): string {
  if (!s) return "";
  const raw =
    s.session_date ||
    s.sessionDate ||
    s.date ||
    s.tanggal ||
    s.training_date ||
    s.start_at ||
    s.scheduled_at ||
    s.created_at;
  if (!raw) return "";
  if (typeof raw === "string") {
    const match = raw.trim().match(/^\d{4}-\d{2}-\d{2}/);
    if (match) return match[0];
  }
  const d = new Date(raw);
  if (!isNaN(d.getTime())) return formatToIsoDate(d);
  return "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export default function TeacherDashboardPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user) as
    | DashboardRecord
    | undefined;
  const { t } = useTranslation();
  const { data: unreadCount = 0 } = useNotificationUnreadCount();
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" &&
      (user?.role === "employee" || user?.role === "admin"));

  const { data: coachProfileData } = useCoachProfile({ enabled: !isStaff });
  const { data: staffProfileData } = useStaffOrCoachProfile();
  const profile = (
    isStaff
      ? staffProfileData || coachProfileData
      : coachProfileData || staffProfileData
  ) as DashboardProfile | undefined;
  const displayName = resolveDashboardName(user, profile, isStaff);
  const coachAgeGroups = useMemo(
    () => getCoachAgeGroups(profile, isStaff),
    [profile, isStaff],
  );
  const coachTeamBadges = useMemo(
    () => getCoachTeamBadges(profile, user),
    [profile, user],
  );

  const [selectedMaterialSession, setSelectedMaterialSession] =
    useState<DashboardSchedule | null>(null);
  const { data: materialDetail, isLoading: isMaterialLoading } =
    useSessionMaterial(
      selectedMaterialSession?.id
        ? String(selectedMaterialSession.id)
        : undefined,
    );

  const { today, future } = useMemo(() => getDateRange(), []);
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() =>
    getMondayOfWeek(new Date())
  );
  const [selectedDay, setSelectedDay] = useState<string>(() =>
    formatToIsoDate(new Date())
  );

  const weekStartIso = useMemo(
    () => formatToIsoDate(currentWeekMonday),
    [currentWeekMonday]
  );

  // Filter & State Pemilihan Skuad (Untuk Official/Staff)
  const [selectedSquadId, setSelectedSquadId] = useState<string>("");
  const [selectedAgeClassId, setSelectedAgeClassId] = useState<string | number | undefined>(undefined);
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [kuFilter, setKuFilter] = useState<string>("ALL");
  const [modalSearch, setModalSearch] = useState("");

  const { data: rawCoachSquads = [], isLoading: isCoachSquadsLoading } =
    useCoachSquads({ enabled: !isStaff });
  const { data: rawEmpSquads = [], isLoading: isEmpSquadsLoading } =
    useEmployeeSquads(undefined, { enabled: isStaff });
  const { data: rawSessionFilters } = useEmployeeSessionFilters(
    undefined,
    { enabled: isStaff }
  );
  const rawSquadsData = isStaff ? rawEmpSquads : rawCoachSquads;
  const isSquadsLoading = isStaff ? isEmpSquadsLoading : isCoachSquadsLoading;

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
          getLocalizedText(ac?.name) ||
          getLocalizedText(ac?.title) ||
          ac?.code ||
          (ac?.age ? `U ${ac.age}` : "");
        if (ac?.id && rawName) {
          const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
          map.set(String(ac.id), formatted);
        }
      });
    }
    return map;
  }, [rawSessionFilters]);

  // Opsi Kelompok Usia Dinamis (Pills)
  const dynamicKuOptions = useMemo(() => {
    const list: { id?: string | number; label: string; value: string }[] = [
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
      apiClasses.forEach((ac: any) => {
        const rawName =
          getLocalizedText(ac?.name) ||
          getLocalizedText(ac?.title) ||
          ac?.code ||
          (ac?.age ? `U ${ac.age}` : `ID-${ac?.id}`);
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

    const squadsSource = isStaff
      ? (Array.isArray(rawEmpSquads) && rawEmpSquads.length > 0
          ? rawEmpSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : rawCoachSquads;

    if (Array.isArray(squadsSource) && squadsSource.length > 0) {
      squadsSource.forEach((sq: any) => {
        const sqAgeClassId = sq?.age_class_id || sq?.age_class?.id;
        const mappedFromId = sqAgeClassId ? ageClassMap.get(String(sqAgeClassId)) : undefined;
        const rawKu =
          mappedFromId ||
          getLocalizedText(sq?.age_class?.name) ||
          sq?.age_class?.code ||
          getLocalizedText(sq?.age_class_name) ||
          getLocalizedText(sq?.age_class) ||
          getLocalizedText(sq?.age_group) ||
          getLocalizedText(sq?.age_category) ||
          getLocalizedText(sq?.ku);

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
  }, [isStaff, rawEmpSquads, rawSessionFilters, rawCoachSquads, ageClassMap]);

  // Daftar Skuad / Tim Dinamis MURNI dari respons API
  const availableSquads: SquadItem[] = useMemo(() => {
    const rawList = isStaff
      ? (Array.isArray(rawEmpSquads) && rawEmpSquads.length > 0
          ? rawEmpSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : rawCoachSquads;

    if (Array.isArray(rawList) && rawList.length > 0) {
      return rawList.map((sq: any, idx: number) => {
        const sqAgeClassId = String(sq?.age_class_id || sq?.age_class?.id || "").trim();

        let cleanKu = sqAgeClassId ? ageClassMap.get(sqAgeClassId) : undefined;
        if (!cleanKu) {
          const rawKu =
            getLocalizedText(sq?.age_class?.name) ||
            sq?.age_class?.code ||
            getLocalizedText(sq?.age_class_name) ||
            getLocalizedText(sq?.age_class) ||
            getLocalizedText(sq?.age_group) ||
            getLocalizedText(sq?.age_category) ||
            getLocalizedText(sq?.ku);
          if (rawKu) {
            cleanKu = formatKelompokUsia(String(rawKu)).replace(/^U-?/i, "U ");
          }
        }

        const rawTeamName = getLocalizedText(sq?.name) || getLocalizedText(sq?.team_name);
        if (!cleanKu && rawTeamName) {
          const match = rawTeamName.match(/U[- ]?(\d+)/i);
          if (match) {
            cleanKu = `U ${match[1]}`;
          }
        }

        const teamName = rawTeamName || (cleanKu ? `${cleanKu} (Tim ${idx + 1})` : `Tim ${idx + 1}`);
        const coachName =
          getLocalizedText(sq?.coach?.full_name) ||
          getLocalizedText(sq?.coach?.name) ||
          getLocalizedText(sq?.coach_name) ||
          getLocalizedText(sq?.head_coach) ||
          getLocalizedText(sq?.instructor) ||
          "";

        const scheduleStr =
          getLocalizedText(sq?.schedule) ||
          getLocalizedText(sq?.training_schedule) ||
          getLocalizedText(sq?.days_schedule) ||
          "";

        return {
          id: String(sq.id || `sq-${idx}`),
          ku: cleanKu || "",
          ageClassId: sqAgeClassId || undefined,
          age_class_id: sqAgeClassId || undefined,
          teamName,
          shortName: getLocalizedText(sq?.short_name) || teamName,
          name: rawTeamName || teamName,
          ageCategory:
            getLocalizedText(sq?.age_category) ||
            getLocalizedText(sq?.age_class?.description) ||
            getLocalizedText(sq?.description) ||
            (cleanKu ? `Kelompok Usia ${cleanKu}` : ""),
          schedule: scheduleStr,
          field: getLocalizedText(sq?.field) || getLocalizedText(sq?.location) || "",
          headCoach: coachName,
          students: Array.isArray(sq?.students) ? sq.students : [],
        };
      });
    }

    return [];
  }, [isStaff, rawEmpSquads, rawSessionFilters, rawCoachSquads, ageClassMap]);

  // Skuad yang sedang terpilih saat ini
  const currentSquad: SquadItem | null = useMemo(() => {
    if (availableSquads.length === 0) return null;
    if (!selectedSquadId || selectedSquadId === "ALL") return null;
    return availableSquads.find((sq) => sq.id === selectedSquadId) || null;
  }, [availableSquads, selectedSquadId]);

  // Filter skuad untuk modal pencarian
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

  // Auto-pilih skuad pertama untuk official/staf jika belum ada yang terpilih
  useEffect(() => {
    if (isStaff && availableSquads.length > 0 && !selectedSquadId) {
      const first = availableSquads[0];
      setSelectedSquadId(first.id);
      if (first.ageClassId) {
        setSelectedAgeClassId(first.ageClassId);
      }
      if (first.ku && first.ku !== "-") {
        setKuFilter(first.ku);
      }
    }
  }, [isStaff, availableSquads, selectedSquadId]);

  const { data: rawCoachSchedules = [], isLoading: isCoachSchedulesLoading } =
    useCoachSchedules(
      {
        date_from: weekStartIso,
        date_to: future,
        sort: "session_date",
      },
      { enabled: !isStaff },
    );
  const { data: rawEmpSessions = [], isLoading: isEmpSessionsLoading } =
    useEmployeeSessions(
      {
        date_from: weekStartIso,
        date_to: future,
        sort: "session_date",
        squad_id: selectedSquadId && selectedSquadId !== "ALL" ? selectedSquadId : undefined,
        age_class_id: selectedAgeClassId || undefined,
      },
      { enabled: isStaff },
    );
  const rawSchedules = isStaff ? rawEmpSessions : rawCoachSchedules;
  const isSchedulesLoading = isStaff
    ? isEmpSessionsLoading
    : isCoachSchedulesLoading;

  const allSchedulesList = useMemo<DashboardSchedule[]>(() => {
    const list = unpackSchedules(rawSchedules);
    if (isStaff && selectedSquadId && selectedSquadId !== "ALL") {
      const filtered = list.filter((s: any) => {
        const sqId = s.squad_id || s.squad?.id || s.team_id;
        const agId = s.age_class_id || s.age_class?.id;
        if (sqId && String(sqId) === String(selectedSquadId)) return true;
        if (!sqId && selectedAgeClassId && agId && String(agId) === String(selectedAgeClassId)) return true;
        return false;
      });
      return filtered;
    }
    return list;
  }, [rawSchedules, isStaff, selectedSquadId, selectedAgeClassId]);

  // Sesi latihan pada tanggal yang dipilih pada kalender
  const sessionsOnSelectedDay = useMemo(() => {
    return allSchedulesList.filter((s: any) => {
      const sDate = getSessionIsoDate(s);
      return sDate === selectedDay;
    });
  }, [allSchedulesList, selectedDay]);

  const { data: rawCoachStudentLeaves, isLoading: isCoachLeavesLoading } =
    useCoachStudentLeaves(undefined, { enabled: !isStaff });
  const { data: rawEmpStudentLeaves, isLoading: isEmpLeavesLoading } =
    useEmployeeStudentLeaves(undefined, { enabled: isStaff });
  const rawStudentLeaves = isStaff
    ? rawEmpStudentLeaves
    : rawCoachStudentLeaves;
  const isStudentLeavesLoading = isStaff
    ? isEmpLeavesLoading
    : isCoachLeavesLoading;

  const studentLeaves = useMemo<DashboardLeave[]>(() => {
    const list = unwrapRecords(rawStudentLeaves) as DashboardLeave[];
    return [...list].sort((a, b) => {
      const timeA = new Date(
        a.created_at || a.start_date || a.date || 0,
      ).getTime();
      const timeB = new Date(
        b.created_at || b.start_date || b.date || 0,
      ).getTime();
      return timeB - timeA;
    });
  }, [rawStudentLeaves]);

  const { data: rawEmpLeaves } = useEmployeeLeaves(undefined);
  const employeeLeaves = useMemo<DashboardLeave[]>(() => {
    return unwrapRecords(rawEmpLeaves) as DashboardLeave[];
  }, [rawEmpLeaves]);

  const { data: rawCoachInjuries = [] } = useCoachInjuries();
  const injuriesList = useMemo(() => {
    const raw = rawCoachInjuries as unknown;
    return Array.isArray(raw)
      ? raw.filter(isRecord)
      : isRecord(raw) && Array.isArray(raw.data)
        ? raw.data.filter(isRecord)
        : [];
  }, [rawCoachInjuries]);

  // Ekstrak daftar skuad pelatih dari API atau profil
  const coachSquadsList = useMemo(() => {
    const fromApi = Array.isArray(rawSquadsData)
      ? rawSquadsData
      : Array.isArray((rawSquadsData as any)?.data)
        ? (rawSquadsData as any).data
        : Array.isArray((rawSquadsData as any)?.squads)
          ? (rawSquadsData as any).squads
          : [];
    if (fromApi.length > 0) return fromApi;

    const fromProfile =
      profile?.teams ||
      (profile as any)?.squads ||
      user?.teams ||
      (user as any)?.squads;
    if (Array.isArray(fromProfile) && fromProfile.length > 0) return fromProfile;

    return [];
  }, [rawSquadsData, profile, user]);

  const activeSquadIds = useMemo(() => {
    const set = new Set<string>();
    sessionsOnSelectedDay.forEach((s: any) => {
      const sqId = s.squad_id || s.squad?.id || s.team_id || s.age_class_id;
      if (sqId) set.add(String(sqId));
    });
    return Array.from(set);
  }, [sessionsOnSelectedDay]);

  // Total Skuad Aktif:
  // Untuk official: jika pilih skuad tertentu, tampilkan 1 skuad aktif (atau total skuad jika ALL)
  // Untuk pelatih: total skuad pelatih (minimal 1)
  const totalActiveSquads = useMemo(() => {
    if (isStaff) {
      if (selectedSquadId && selectedSquadId !== "ALL") {
        return 1;
      }
      return availableSquads.length > 0 ? availableSquads.length : 1;
    }
    if (coachSquadsList.length > 0) return coachSquadsList.length;
    if (activeSquadIds.length > 0) return activeSquadIds.length;
    return 1;
  }, [isStaff, selectedSquadId, availableSquads, coachSquadsList, activeSquadIds]);

  // Skuad target untuk mengambil ringkasan presensi kehadiran siswa
  const targetSquadId = useMemo(() => {
    if (isStaff && selectedSquadId && selectedSquadId !== "ALL") {
      return selectedSquadId;
    }
    if (sessionsOnSelectedDay.length > 0) {
      const s = sessionsOnSelectedDay[0] as any;
      const sqId = s.squad_id || s.squad?.id || s.team_id || s.age_class_id;
      if (sqId) return String(sqId);
    }
    if (coachSquadsList.length > 0) {
      const sq = coachSquadsList[0] as any;
      const sqId = sq.id || sq.squad_id || sq.team_id;
      if (sqId) return String(sqId);
    }
    if (isStaff && availableSquads.length > 0) {
      return String(availableSquads[0].id);
    }
    return undefined;
  }, [isStaff, selectedSquadId, sessionsOnSelectedDay, coachSquadsList, availableSquads]);

  // ID sesi latihan pada tanggal yang dipilih
  const targetSessionId = useMemo(() => {
    if (sessionsOnSelectedDay.length > 0) {
      const s = sessionsOnSelectedDay[0] as any;
      if (s?.id) return String(s.id);
    }
    return null;
  }, [sessionsOnSelectedDay]);

  // Query presensi langsung sesi latihan (/api/v1/pwa/coach/sessions/:sessionId/attendance)
  const { data: sessionAttendanceData, isLoading: isSessionAttendanceLoading } =
    useCoachSessionAttendance(targetSessionId, {
      enabled: Boolean(targetSessionId),
    });

  // Query ringkasan presensi kehadiran siswa (/api/v1/pwa/coach/squads/:squadId/attendance/summary?date=:selectedDay)
  const { data: squadSummaryData, isLoading: isSquadSummaryLoading } =
    useCoachSquadAttendanceSummary(targetSquadId, selectedDay, {
      enabled: Boolean(targetSquadId),
    });

  // Query siswa dalam skuad (untuk total pemain jika tidak tercantum di summary)
  const { data: squadStudentsData } = useCoachSquadStudents(targetSquadId, {
    enabled: Boolean(targetSquadId),
  });

  // Ringkasan presensi siswa dari seluruh layer data absensi resmi
  const sessionStudentStats = useMemo(() => {
    let present = 0;
    let total = 0;
    let hasData = false;

    // 1. Dari endpoint presensi sesi latihan (/pwa/coach/sessions/:sessionId/attendance)
    if (sessionAttendanceData) {
      const recMap = getAttendanceRecordMap(sessionAttendanceData);
      const entries = Object.entries(recMap);
      if (entries.length > 0) {
        const pCount = entries.filter(([, st]) => st === "Hadir").length;
        present = Math.max(present, pCount);
        total = Math.max(total, entries.length);
        hasData = true;
      }
    }

    // 2. Dari endpoint ringkasan kehadiran skuad (/pwa/coach/squads/:squadId/attendance/summary)
    if (squadSummaryData) {
      const p =
        squadSummaryData.present ??
        squadSummaryData.present_count ??
        squadSummaryData.present_students ??
        squadSummaryData.total_present ??
        squadSummaryData.hadir;
      const tot =
        squadSummaryData.total_students ??
        squadSummaryData.total ??
        squadSummaryData.total_players ??
        squadSummaryData.student_count;

      if (typeof p === "number") {
        present = Math.max(present, p);
        hasData = true;
      }
      if (typeof tot === "number") {
        total = Math.max(total, tot);
      }
    }

    // 3. Dari objek sesi latihan pada hari terpilih (embedded attendances)
    if (sessionsOnSelectedDay.length > 0) {
      sessionsOnSelectedDay.forEach((s: any) => {
        const recMap = getAttendanceRecordMap(s);
        const entries = Object.entries(recMap);
        if (entries.length > 0) {
          const pCount = entries.filter(([, st]) => st === "Hadir").length;
          present = Math.max(present, pCount);
          total = Math.max(total, entries.length);
          hasData = true;
        }

        if (s.attendance_summary && typeof s.attendance_summary === "object") {
          const summaryP =
            s.attendance_summary.present ??
            s.attendance_summary.hadir ??
            s.attendance_summary.present_count;
          const summaryTot =
            s.attendance_summary.total ??
            s.attendance_summary.total_students;
          if (typeof summaryP === "number") {
            present = Math.max(present, summaryP);
            hasData = true;
          }
          if (typeof summaryTot === "number") {
            total = Math.max(total, summaryTot);
          }
        } else if (typeof s.present_count === "number") {
          present = Math.max(present, s.present_count);
          hasData = true;
        }

        const sTot = s.total_students || s.students_count || s.student_count;
        if (typeof sTot === "number") {
          total = Math.max(total, sTot);
        }
      });
    }

    // 4. Dari penyimpanan lokal/offline jika ada presensi yang diinput lewat /pelatih/absensi
    if (typeof window !== "undefined") {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(`coach_att_${selectedDay}`)) {
            const raw = localStorage.getItem(k);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed && typeof parsed === "object") {
                const entries = Object.entries(parsed);
                const localPresent = entries.filter(
                  ([, st]) => st === "Hadir" || st === "present"
                ).length;
                if (localPresent > 0 || entries.length > 0) {
                  present = Math.max(present, localPresent);
                  total = Math.max(total, entries.length);
                  hasData = true;
                }
              }
            }
          }
        }
      } catch {}
    }

    // Fallback total siswa dari data roster skuad jika total belum terisi
    if (total === 0 && Array.isArray(squadStudentsData) && squadStudentsData.length > 0) {
      total = squadStudentsData.length;
    }

    let rate = 0;
    if (squadSummaryData && typeof squadSummaryData.percentage === "number") {
      rate = squadSummaryData.percentage;
    } else if (total > 0) {
      rate = Math.round((present / total) * 100);
    }

    return {
      presentPlayers: present,
      totalPlayers: total,
      attendanceRate: rate,
    };
  }, [
    sessionAttendanceData,
    squadSummaryData,
    sessionsOnSelectedDay,
    selectedDay,
    squadStudentsData,
  ]);

  const unreadStudentLeaves = useUnreadStudentLeavesCount(studentLeaves);
  const unreadEmployeeLeaves = useUnreadEmployeeLeavesCount(employeeLeaves);
  const pendingLeavesCount = unreadStudentLeaves + unreadEmployeeLeaves;
  const pendingInjuriesCount = useUnreadInjuriesCount(injuriesList);

  const closestDate = allSchedulesList[0]?.session_date;
  const scheduleTitle =
    closestDate === today
      ? t("dash_today_schedule")
      : closestDate
        ? `${t("coach_dash_schedule_title")} (${new Date(closestDate).toLocaleDateString("id-ID", { day: "numeric", month: "short" })})`
        : t("coach_dash_schedule_title");

  if (selectedMaterialSession) {
    return (
      <MaterialSessionDetail
        session={selectedMaterialSession}
        material={materialDetail}
        isLoading={isMaterialLoading}
        onBack={() => setSelectedMaterialSession(null)}
      />
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      <DashboardHeader
        isStaff={isStaff}
        displayName={displayName}
        profile={profile}
        avatarUrl={
          profile?.photo_url || profile?.avatar_url || user?.avatar_url
        }
        coachAgeGroups={coachAgeGroups}
        coachTeamBadges={coachTeamBadges}
        unreadCount={unreadCount}
        onOpenNotifications={() => router.push("/pelatih/notifikasi")}
      />

      <main className="px-5 -mt-5 relative z-20 space-y-6">
        <QuickActions
          pendingLeavesCount={pendingLeavesCount}
          pendingInjuriesCount={pendingInjuriesCount}
          onOpenAttendance={() => router.push("/pelatih/absensi")}
          onOpenLeaves={() => router.push("/pelatih/izin")}
          onOpenMaterials={() => router.push("/pelatih/materi")}
          onOpenInjuries={() => router.push("/pelatih/cidera")}
        />

        <section className="overflow-hidden rounded-[24px] shadow-sm">
          <HomeBannerCarousel detailBasePath="/pelatih/banner" />
        </section>

        {/* PILIHAN TIM / SKUAD UNTUK OFFICIAL (STAFF) */}
        {isStaff && (
          <section className="animate-in fade-in duration-200">
            <button
              type="button"
              onClick={() => setIsSquadModalOpen(true)}
              className="w-full text-left bg-gradient-to-r from-blue-50/95 via-white to-blue-50/70 hover:from-blue-100/90 hover:to-white border border-blue-200 hover:border-blue-300 rounded-2xl p-3.5 transition-all shadow-xs hover:shadow-md cursor-pointer group flex items-center justify-between gap-3"
            >
              <div className="flex items-center space-x-3 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0D47A1] to-blue-600 text-white flex flex-col items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                  <Users className="w-5 h-5" />
                  <span className="text-[8px] font-black tracking-wider uppercase opacity-90 -mt-0.5">
                    {currentSquad?.ku || "ALL"}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5 mb-1 flex-wrap gap-y-1">
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-blue-100/90 border border-blue-200 text-[10px] font-bold text-[#0D47A1] whitespace-nowrap shrink-0">
                      <Sparkles className="w-3 h-3 text-blue-600 shrink-0" />
                      <span>Akses Official</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium truncate">
                      • Ketuk untuk ganti skuad
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight truncate">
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
                      <span>Semua Skuad / Tim SSB</span>
                    )}
                  </h3>
                  {currentSquad?.students && currentSquad.students.length > 0 ? (
                    <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                      {currentSquad.students.length} Siswa Terdaftar
                      {currentSquad.headCoach ? ` • Pelatih: ${currentSquad.headCoach}` : ""}
                    </p>
                  ) : currentSquad?.headCoach ? (
                    <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                      Pelatih: {currentSquad.headCoach}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                      Pilih tim untuk melihat presensi & jadwal spesifik
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white group-hover:bg-[#0D47A1] text-[#0D47A1] group-hover:text-white border border-blue-200 group-hover:border-[#0D47A1] text-xs font-bold transition-all shrink-0 shadow-2xs">
                <span>Pilih Tim</span>
                <ChevronDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
              </div>
            </button>
          </section>
        )}

        <DailySummary
          totalActivePlayers={totalActiveSquads}
          presentPlayers={sessionStudentStats.presentPlayers}
          attendanceRate={sessionStudentStats.attendanceRate}
          isLoading={
            isSquadsLoading ||
            isSchedulesLoading ||
            (Boolean(targetSquadId) && isSquadSummaryLoading)
          }
        />
        <SchedulePreview
          schedules={allSchedulesList}
          isLoading={isSchedulesLoading}
          title={scheduleTitle}
          onOpenSchedule={() => router.push("/pelatih/jadwal")}
          onOpenMaterials={() => router.push("/pelatih/materi")}
          onOpenMaterial={setSelectedMaterialSession}
          selectedDay={selectedDay}
          onSelectDay={(dayIso) => {
            setSelectedDay(dayIso || today);
          }}
          currentWeekMonday={currentWeekMonday}
          onWeekChange={setCurrentWeekMonday}
          selectedSquadId={isStaff ? selectedSquadId : undefined}
          selectedAgeClassId={isStaff ? selectedAgeClassId : undefined}
        />
        <LeavePreview
          leaves={studentLeaves}
          isLoading={isStudentLeavesLoading}
          onOpenLeaves={() => router.push("/pelatih/izin")}
        />
        <AnnouncementPreview
          onOpen={(id) => router.push(`/pelatih/pengumuman/${id}`)}
        />
      </main>

      {/* SQUAD SELECTION MODAL (OFFICIAL / STAFF) */}
      <SquadSelectionModal
        isOpen={isStaff && isSquadModalOpen}
        onClose={() => setIsSquadModalOpen(false)}
        selectedSquadId={selectedSquadId}
        onSelectSquad={(squad) => {
          setSelectedSquadId(squad.id);
          if (squad.ageClassId) {
            setSelectedAgeClassId(squad.ageClassId);
          }
          if (squad.ku && squad.ku !== "-") {
            setKuFilter(squad.ku);
          }
          setIsSquadModalOpen(false);
          toast.success(`Menampilkan data ${squad.ku} (${squad.teamName})`);
        }}
        onSelectAll={() => {
          setSelectedSquadId("ALL");
          setSelectedAgeClassId(undefined);
          setKuFilter("ALL");
          setIsSquadModalOpen(false);
          toast.success("Menampilkan semua data skuad SSB");
        }}
        kuFilter={kuFilter}
        onKuFilterChange={(ku, ageClassId) => {
          setKuFilter(ku);
          setSelectedAgeClassId(ageClassId);
        }}
        dynamicKuOptions={dynamicKuOptions}
        modalSearch={modalSearch}
        onModalSearchChange={setModalSearch}
        modalFilteredSquads={modalFilteredSquads}
        availableSquads={availableSquads}
      />

      <MobileDock />
    </div>
  );
}
