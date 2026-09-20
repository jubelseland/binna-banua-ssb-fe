/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  useCoachProfile,
  useStaffOrCoachProfile,
  useCoachStudentLeaves,
  useCoachSquads,
  useCoachSquadAttendanceSummary,
  useCoachSessionAttendance,
  useCoachSquadStudents,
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
import {
  useUnreadInjuriesCount,
  useUnreadStudentLeavesCount,
  useUnreadEmployeeLeavesCount,
} from "@/lib/utils/coach-notification-tracker";
import { getAttendanceRecordMap } from "@/lib/api/coach/coach-attendance.utils";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import type {
  DashboardLeave,
  DashboardProfile,
  DashboardRecord,
  DashboardSchedule,
  KuOption,
  SessionStudentStats,
} from "./types";
import {
  buildDashboardAgeClassMap,
  buildDashboardAvailableSquads,
  buildDashboardKuOptions,
  formatToIsoDate,
  getCoachAgeGroups,
  getCoachTeamBadges,
  getDateRange,
  getMondayOfWeek,
  getSessionIsoDate,
  isRecord,
  resolveDashboardName,
  unpackSchedules,
  unwrapRecords,
} from "./dashboard-helpers";

export function useDashboardData() {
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
    [profile, isStaff]
  );
  const coachTeamBadges = useMemo(
    () => getCoachTeamBadges(profile, user),
    [profile, user]
  );

  const [selectedMaterialSession, setSelectedMaterialSession] =
    useState<DashboardSchedule | null>(null);
  const { data: materialDetail, isLoading: isMaterialLoading } =
    useSessionMaterial(
      selectedMaterialSession?.id
        ? String(selectedMaterialSession.id)
        : undefined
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
  const [selectedAgeClassId, setSelectedAgeClassId] = useState<
    string | number | undefined
  >(undefined);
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

  const ageClassMap = useMemo(() => {
    return buildDashboardAgeClassMap(rawSessionFilters);
  }, [rawSessionFilters]);

  const dynamicKuOptions = useMemo(() => {
    return buildDashboardKuOptions(
      isStaff,
      rawEmpSquads,
      rawSessionFilters,
      rawCoachSquads,
      ageClassMap
    );
  }, [isStaff, rawEmpSquads, rawSessionFilters, rawCoachSquads, ageClassMap]);

  const availableSquads: SquadItem[] = useMemo(() => {
    return buildDashboardAvailableSquads(
      isStaff,
      rawEmpSquads,
      rawSessionFilters,
      rawCoachSquads,
      ageClassMap
    );
  }, [isStaff, rawEmpSquads, rawSessionFilters, rawCoachSquads, ageClassMap]);

  const currentSquad: SquadItem | null = useMemo(() => {
    if (availableSquads.length === 0) return null;
    if (!selectedSquadId || selectedSquadId === "ALL") return null;
    return availableSquads.find((sq) => sq.id === selectedSquadId) || null;
  }, [availableSquads, selectedSquadId]);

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
        (sq.teamName &&
          sq.teamName.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter)) ||
        (sq.name &&
          sq.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter));

      const matchKu =
        kuFilter === "ALL" ? true : matchAgeClassId || matchKuName;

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
      { enabled: !isStaff }
    );
  const { data: rawEmpSessions = [], isLoading: isEmpSessionsLoading } =
    useEmployeeSessions(
      {
        date_from: weekStartIso,
        date_to: future,
        sort: "session_date",
        squad_id:
          selectedSquadId && selectedSquadId !== "ALL"
            ? selectedSquadId
            : undefined,
        age_class_id: selectedAgeClassId || undefined,
      },
      { enabled: isStaff }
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
        if (
          !sqId &&
          selectedAgeClassId &&
          agId &&
          String(agId) === String(selectedAgeClassId)
        )
          return true;
        return false;
      });
      return filtered;
    }
    return list;
  }, [rawSchedules, isStaff, selectedSquadId, selectedAgeClassId]);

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
        a.created_at || a.start_date || a.date || 0
      ).getTime();
      const timeB = new Date(
        b.created_at || b.start_date || b.date || 0
      ).getTime();
      return timeB - timeA;
    });
  }, [rawStudentLeaves]);

  const { data: rawEmpLeaves } = useEmployeeLeaves(undefined, {
    enabled: isStaff,
  });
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

  const targetSessionId = useMemo(() => {
    if (sessionsOnSelectedDay.length > 0) {
      const s = sessionsOnSelectedDay[0] as any;
      if (s?.id) return String(s.id);
    }
    return null;
  }, [sessionsOnSelectedDay]);

  const { data: sessionAttendanceData } = useCoachSessionAttendance(
    targetSessionId,
    {
      enabled: Boolean(targetSessionId),
    }
  );

  const { data: squadSummaryData, isLoading: isSquadSummaryLoading } =
    useCoachSquadAttendanceSummary(targetSquadId, selectedDay, {
      enabled: Boolean(targetSquadId),
    });

  const { data: squadStudentsData } = useCoachSquadStudents(targetSquadId, {
    enabled: Boolean(targetSquadId),
  });

  const sessionStudentStats = useMemo<SessionStudentStats>(() => {
    let present = 0;
    let total = 0;

    if (sessionAttendanceData) {
      const recMap = getAttendanceRecordMap(sessionAttendanceData);
      const entries = Object.entries(recMap);
      if (entries.length > 0) {
        const pCount = entries.filter(([, st]) => st === "Hadir").length;
        present = Math.max(present, pCount);
        total = Math.max(total, entries.length);
      }
    }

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
      }
      if (typeof tot === "number") {
        total = Math.max(total, tot);
      }
    }

    if (sessionsOnSelectedDay.length > 0) {
      sessionsOnSelectedDay.forEach((s: any) => {
        const recMap = getAttendanceRecordMap(s);
        const entries = Object.entries(recMap);
        if (entries.length > 0) {
          const pCount = entries.filter(([, st]) => st === "Hadir").length;
          present = Math.max(present, pCount);
          total = Math.max(total, entries.length);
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
          }
          if (typeof summaryTot === "number") {
            total = Math.max(total, summaryTot);
          }
        } else if (typeof s.present_count === "number") {
          present = Math.max(present, s.present_count);
        }

        const sTot = s.total_students || s.students_count || s.student_count;
        if (typeof sTot === "number") {
          total = Math.max(total, sTot);
        }
      });
    }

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
                }
              }
            }
          }
        }
      } catch {}
    }

    if (
      total === 0 &&
      Array.isArray(squadStudentsData) &&
      squadStudentsData.length > 0
    ) {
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

  const handleSelectSquad = (squad: SquadItem) => {
    setSelectedSquadId(squad.id);
    if (squad.ageClassId) {
      setSelectedAgeClassId(squad.ageClassId);
    }
    if (squad.ku && squad.ku !== "-") {
      setKuFilter(squad.ku);
    }
    setIsSquadModalOpen(false);
    toast.success("Filter Skuad Diterapkan", {
      description: `Menampilkan jadwal dan data siswa untuk ${squad.ku} (${squad.teamName}).`,
      duration: 3000,
    });
  };

  const handleSelectAllSquads = () => {
    setSelectedSquadId("ALL");
    setSelectedAgeClassId(undefined);
    setKuFilter("ALL");
    setIsSquadModalOpen(false);
    toast.success("Semua Skuad Ditampilkan", {
      description: "Menampilkan jadwal dan data siswa untuk seluruh kelompok usia SSB.",
      duration: 3000,
    });
  };

  const handleKuFilterChange = (ku: string, ageClassId?: string | number) => {
    setKuFilter(ku);
    setSelectedAgeClassId(ageClassId);
  };

  return {
    router,
    isStaff,
    displayName,
    profile,
    user,
    unreadCount,
    coachAgeGroups,
    coachTeamBadges,
    selectedMaterialSession,
    setSelectedMaterialSession,
    materialDetail,
    isMaterialLoading,
    today,
    selectedDay,
    setSelectedDay,
    currentWeekMonday,
    setCurrentWeekMonday,
    selectedSquadId,
    selectedAgeClassId,
    isSquadModalOpen,
    setIsSquadModalOpen,
    kuFilter,
    modalSearch,
    setModalSearch,
    dynamicKuOptions,
    availableSquads,
    currentSquad,
    modalFilteredSquads,
    allSchedulesList,
    isSchedulesLoading,
    scheduleTitle,
    studentLeaves,
    isStudentLeavesLoading,
    pendingLeavesCount,
    pendingInjuriesCount,
    totalActiveSquads,
    sessionStudentStats,
    isSquadsLoading,
    targetSquadId,
    isSquadSummaryLoading,
    handleSelectSquad,
    handleSelectAllSquads,
    handleKuFilterChange,
  };
}
