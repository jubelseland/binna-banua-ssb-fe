/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useCoachSchedules, useOpenCoachSession } from "@/lib/api/schedules/use-schedules";
import {
  useCoachProfile,
  useCoachSessionAttendance,
  useCoachSessionDetail,
  useCoachSessions,
  useCoachSquads,
  useCoachSquadDetail,
  useCoachSquadStudents,
  useUpdateCoachSessionAttendance,
  formatKelompokUsia,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeSessionFilters,
  useEmployeeSquads,
  useEmployeeSessions,
  useEmployeeSessionDetail,
  useEmployeeSessionAttendance,
  useUpdateEmployeeSessionAttendance,
} from "@/lib/api/employee/use-employee";
import type { AttendanceStatus, Student, SquadItem, AttendanceRecordMap } from "./types";
import {
  toDateStr,
  extractSessionDate,
  toApiAttendanceStatus,
  getAttendanceRecordMap,
  getApiStudents,
  getStorageKey,
  loadSavedAttendance,
  saveAttendanceToStorage,
  resolveSquadInfo,
  checkSessionClosed,
} from "@/lib/api/coach/coach-attendance.utils";
import {
  checkItemPresent,
  getUserScopedKey,
  loadStorageSet,
} from "@/lib/api/coach/coach-checkin.utils";
import {
  buildAgeClassMap,
  buildAvailableSquads,
  buildSessionQueryParams,
  extractActiveSessions,
  matchSession,
  calculateScheduledDates,
  formatDateToIndonesian,
} from "./attendance-helpers";

export function useAttendanceData() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const searchParams = useSearchParams();

  const [selectedDate, setSelectedDate] = useState<string>(
    () => searchParams.get("date") || toDateStr(new Date())
  );
  const [selectedSquadId, setSelectedSquadId] = useState<string>(
    () => searchParams.get("kelas") || ""
  );
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [modalSearch, setModalSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecordMap>({});
  const [isSaving, setIsSaving] = useState(false);
  const [kuFilter, setKuFilter] = useState<string>("ALL");

  const user = usePwaUserStore((state) => state.user);
  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const requestedSessionId = searchParams.get("session_id") || searchParams.get("sessionId");
  const { data: coachRequestedDetail } = useCoachSessionDetail(!isStaff ? requestedSessionId : null);
  const { data: empRequestedDetail } = useEmployeeSessionDetail(isStaff ? requestedSessionId : null, {
    enabled: isStaff && Boolean(requestedSessionId),
  });
  const requestedSessionDetail = isStaff ? empRequestedDetail : coachRequestedDetail;

  const { data: coachProfile } = useCoachProfile({ enabled: !isStaff });
  const { data: apiSquads = [], isLoading: isSquadsLoading } = useCoachSquads({ enabled: !isStaff });
  const { data: rawSessionFilters } = useEmployeeSessionFilters(undefined, { enabled: isStaff });
  const { data: employeeSquads = [], isLoading: isEmployeeSquadsLoading } = useEmployeeSquads(undefined, { enabled: isStaff });

  const ageClassMap = useMemo(() => {
    return buildAgeClassMap(rawSessionFilters, employeeSquads, coachProfile, user, apiSquads);
  }, [rawSessionFilters, employeeSquads, coachProfile, user, apiSquads]);

  const allSquadSources = useMemo(() => {
    const coachAny = coachProfile as any;
    const userAny = user as any;
    return [
      ...(Array.isArray(employeeSquads) ? employeeSquads : []),
      ...(Array.isArray(apiSquads) ? apiSquads : []),
      ...(Array.isArray(coachAny?.teams) ? coachAny.teams : []),
      ...(Array.isArray(coachAny?.squads) ? coachAny.squads : []),
      ...(Array.isArray(userAny?.teams) ? userAny.teams : []),
      ...(Array.isArray(userAny?.squads) ? userAny.squads : []),
    ];
  }, [employeeSquads, apiSquads, coachProfile, user]);

  const availableSquads: SquadItem[] = useMemo(() => {
    return buildAvailableSquads(
      isStaff,
      employeeSquads,
      rawSessionFilters,
      allSquadSources,
      apiSquads,
      ageClassMap
    );
  }, [isStaff, employeeSquads, rawSessionFilters, allSquadSources, apiSquads, ageClassMap]);

  useEffect(() => {
    if (!selectedSquadId && availableSquads.length > 0) {
      const q = searchParams.get("kelas");
      if (q) {
        const match = availableSquads.find(
          (s) =>
            s.id.toLowerCase() === q.toLowerCase() ||
            s.ku.toLowerCase().includes(q.toLowerCase())
        );
        if (match) {
          setSelectedSquadId(match.id);
          return;
        }
      }
      if (!isStaff) {
        setSelectedSquadId(availableSquads[0].id);
      }
    }
  }, [availableSquads, selectedSquadId, searchParams, isStaff]);

  const sessionQueryParams = useMemo(() => {
    return buildSessionQueryParams(selectedSquadId, availableSquads);
  }, [selectedSquadId, availableSquads]);

  const { data: apiSchedulesData, isLoading: isCoachSchedulesLoading } = useCoachSchedules(sessionQueryParams, { enabled: !isStaff });
  const { data: coachSessionsData } = useCoachSessions(undefined, { enabled: !isStaff });
  const { data: employeeSessionsData, isLoading: isEmployeeSessionsLoading } = useEmployeeSessions(sessionQueryParams, { enabled: isStaff });

  const activeSessions = useMemo(() => {
    const sources = isStaff
      ? [employeeSessionsData, apiSchedulesData, rawSessionFilters]
      : [coachSessionsData, apiSchedulesData, rawSessionFilters];
    return extractActiveSessions(sources);
  }, [isStaff, apiSchedulesData, coachSessionsData, employeeSessionsData, rawSessionFilters]);

  const isSessionsLoading = isStaff ? isEmployeeSessionsLoading : isCoachSchedulesLoading;

  useEffect(() => {
    if (requestedSessionDetail) {
      const rawDate = extractSessionDate(requestedSessionDetail);
      if (rawDate && rawDate.length === 10) setSelectedDate(rawDate);
      const sqId = requestedSessionDetail.squad_id || requestedSessionDetail.squad?.id;
      if (sqId) setSelectedSquadId(String(sqId));
    }
  }, [requestedSessionDetail]);

  const matchingSession = useMemo<any>(() => {
    return matchSession(
      activeSessions,
      selectedDate,
      selectedSquadId,
      availableSquads,
      requestedSessionId,
      requestedSessionDetail,
      isStaff
    );
  }, [
    activeSessions,
    requestedSessionId,
    requestedSessionDetail,
    selectedDate,
    selectedSquadId,
    availableSquads,
    isStaff,
  ]);

  const sessionId = matchingSession?.id
    ? String(matchingSession.id)
    : (requestedSessionId ? String(requestedSessionId) : null);

  const { data: coachSessionAttendance, isLoading: isCoachAttendanceLoading } = useCoachSessionAttendance(sessionId, {
    enabled: Boolean(sessionId) && !isStaff,
  });
  const { data: empSessionAttendance, isLoading: isEmpAttendanceLoading } = useEmployeeSessionAttendance(sessionId, {
    enabled: Boolean(sessionId) && isStaff,
  });
  const sessionAttendance = isStaff ? empSessionAttendance : coachSessionAttendance;
  const isAttendanceLoading = isStaff ? isEmpAttendanceLoading : isCoachAttendanceLoading;

  const { data: coachSessionDetail, isLoading: isCoachDetailLoading } = useCoachSessionDetail(!isStaff ? sessionId : null);
  const { data: empSessionDetail, isLoading: isEmpDetailLoading } = useEmployeeSessionDetail(isStaff ? sessionId : null, {
    enabled: isStaff && Boolean(sessionId),
  });
  const sessionDetail = isStaff ? empSessionDetail : coachSessionDetail;
  const isDetailLoading = isStaff ? isEmpDetailLoading : isCoachDetailLoading;

  const squadIdForStudents =
    matchingSession?.squad_id ||
    matchingSession?.squad?.id ||
    sessionDetail?.squad_id ||
    sessionDetail?.squad?.id ||
    requestedSessionDetail?.squad_id ||
    requestedSessionDetail?.squad?.id ||
    selectedSquadId ||
    (!isStaff ? availableSquads[0]?.id : null) ||
    null;

  const { data: squadDetailData, isLoading: isSquadDetailLoading } = useCoachSquadDetail(!isStaff ? squadIdForStudents : null);
  const { data: squadStudentsData, isLoading: isSquadStudentsLoading } = useCoachSquadStudents(!isStaff ? squadIdForStudents : null);
  const updateCoachSessionAttendance = useUpdateCoachSessionAttendance();
  const updateEmployeeSessionAttendance = useUpdateEmployeeSessionAttendance();

  const isDataLoading =
    isSessionsLoading ||
    (isStaff ? isEmployeeSquadsLoading : isSquadsLoading) ||
    (!isStaff && (isSquadDetailLoading || isSquadStudentsLoading)) ||
    (Boolean(sessionId) && (isAttendanceLoading || isDetailLoading));

  const todayIso = useMemo(() => toDateStr(new Date()), []);

  const isSessionClosed = useMemo(() => {
    if (selectedDate && selectedDate < todayIso) return true;
    if (typeof window !== "undefined" && sessionId) {
      try {
        const localCheckOut = localStorage.getItem(`coach_session_checkout_${sessionId}`);
        if (localCheckOut === "true" || localCheckOut === "closed") return true;
      } catch {}
    }
    return checkSessionClosed(
      sessionDetail,
      sessionAttendance,
      matchingSession,
      requestedSessionDetail,
      selectedDate,
      todayIso
    );
  }, [
    selectedDate,
    todayIso,
    sessionId,
    sessionDetail,
    sessionAttendance,
    matchingSession,
    requestedSessionDetail,
  ]);

  const isCoachAttended = useMemo(() => {
    if (!sessionId) return true;
    const item = matchingSession || sessionDetail || requestedSessionDetail;
    const isApiPresent = Boolean(
      checkItemPresent(item?.coach_attendance) ||
      checkItemPresent(item?.employee_attendance) ||
      checkItemPresent(item) ||
      item?.coach_attended ||
      item?.is_coach_attended ||
      item?.coach_checked_in ||
      item?.employee_checked_in ||
      item?.has_coach_attendance ||
      item?.coach_attendance_id ||
      item?.coach_attendance_at
    );
    if (isApiPresent) return true;
    if (typeof window !== "undefined") {
      try {
        const effectiveUserId =
          user?.id ||
          (user as any)?.profiles?.coach?.id ||
          (user as any)?.profiles?.employee?.id;
        const coachInKey = getUserScopedKey(effectiveUserId, "coach_checked_in_sessions");
        const empInKey = getUserScopedKey(effectiveUserId, "employee_checked_in");
        const coachSet = loadStorageSet(coachInKey);
        const empSet = loadStorageSet(empInKey);
        if (coachSet.has(String(sessionId)) || empSet.has(selectedDate)) {
          return true;
        }
      } catch {}
    }
    return false;
  }, [sessionId, matchingSession, sessionDetail, requestedSessionDetail, user, selectedDate]);

  const [sessionOpenedOverrides, setSessionOpenedOverrides] = useState<Record<string, boolean>>({});
  const openSessionMutation = useOpenCoachSession();
  const [isOpeningSession, setIsOpeningSession] = useState(false);

  const isSessionOpened = useMemo(() => {
    if (!sessionId) return false;
    if (isSessionClosed) return false;

    if (sessionOpenedOverrides[sessionId]) return true;
    if (typeof window !== "undefined") {
      try {
        if (localStorage.getItem(`session_opened_${sessionId}`) === "true") return true;
      } catch {}
    }

    const item = matchingSession || sessionDetail || requestedSessionDetail;
    if (!item) return false;

    const rawStatus = String(
      item.status?.value ||
      item.status?.name ||
      item.status ||
      item.session_status ||
      item.state ||
      ""
    ).toLowerCase().trim();

    if (["opened", "open", "in_progress", "ongoing", "dibuka", "berlangsung"].includes(rawStatus)) {
      return true;
    }

    if (
      item.attendance_opened_at ||
      item.attendance_started_at ||
      item.opened_at ||
      item.started_at ||
      item.is_opened ||
      item.is_open ||
      item.is_attendance_open ||
      item.is_attendance_opened
    ) {
      return true;
    }

    const raw = item.rawSession || item.raw || {};
    const rawSt = String(raw.status || "").toLowerCase().trim();
    if (["opened", "open", "in_progress", "ongoing", "dibuka", "berlangsung"].includes(rawSt)) {
      return true;
    }
    if (raw.attendance_opened_at || raw.opened_at || raw.is_opened) {
      return true;
    }

    return false;
  }, [
    sessionId,
    isSessionClosed,
    sessionOpenedOverrides,
    matchingSession,
    sessionDetail,
    requestedSessionDetail,
  ]);

  const handleOpenSession = async () => {
    if (!sessionId) return;
    if (!isCoachAttended) {
      toast.warning("Wajib Absen Masuk", {
        description: "Silakan absen masuk sebelum membuka sesi latihan.",
        action: {
          label: "Absen Masuk",
          onClick: () => router.push(`/pelatih/absen-masuk?sessionId=${sessionId}`),
        },
        duration: 4000,
      });
      return;
    }

    setIsOpeningSession(true);
    const toastId = toast.loading("Membuka absensi sesi...");
    try {
      await openSessionMutation.mutateAsync(sessionId);
      setSessionOpenedOverrides((prev) => ({ ...prev, [sessionId]: true }));
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`session_opened_${sessionId}`, "true");
        } catch {}
      }
      toast.success("Absensi sesi berhasil dibuka!", { id: toastId, duration: 3000 });
    } catch (err: any) {
      toast.error("Gagal membuka absensi sesi", {
        id: toastId,
        description: err?.message || "Terjadi kendala saat membuka sesi di server.",
        duration: 3500,
      });
    } finally {
      setIsOpeningSession(false);
    }
  };

  const currentSquad = useMemo<SquadItem>(() => {
    if (isStaff && !selectedSquadId && !requestedSessionId) {
      return {
        id: "",
        ku: "-",
        teamName: "Pilih Kelas / Tim",
        shortName: "Pilih Kelas / Tim",
        name: "Pilih Kelas / Tim",
        ageCategory: "Belum Memilih Tim",
        schedule: "-",
        field: "-",
        headCoach: "-",
        students: [],
      };
    }

    const activeObj =
      squadDetailData ||
      matchingSession?.squad ||
      sessionDetail?.squad ||
      matchingSession ||
      sessionDetail ||
      requestedSessionDetail;
    const resolved = resolveSquadInfo(activeObj, allSquadSources, coachProfile, ageClassMap);

    const targetSquadId =
      selectedSquadId ||
      activeObj?.squad_id ||
      activeObj?.squad?.id ||
      activeObj?.id ||
      matchingSession?.squad_id ||
      sessionDetail?.squad_id ||
      (!isStaff ? availableSquads[0]?.id : undefined);

    const targetAgeClassId =
      activeObj?.age_class_id ||
      activeObj?.ageClassId ||
      activeObj?.squad?.age_class_id ||
      matchingSession?.age_class_id ||
      sessionDetail?.age_class_id;

    const base =
      availableSquads.find((s) => String(s.id) === String(targetSquadId)) ||
      (targetAgeClassId
        ? availableSquads.find(
            (s) =>
              String(s.age_class_id) === String(targetAgeClassId) ||
              String(s.ageClassId) === String(targetAgeClassId)
          )
        : null) ||
      (!isStaff ? availableSquads[0] : null);

    const id = targetSquadId || base?.id || "";
    const ku =
      resolved.ku && resolved.ku !== "-"
        ? resolved.ku
        : base?.ku && base.ku !== "-"
        ? base.ku
        : "-";
    const shortName =
      resolved.shortName && resolved.shortName !== "-"
        ? resolved.shortName
        : base?.shortName || resolved.name || base?.name || "-";
    const name = resolved.name && resolved.name !== "-" ? resolved.name : base?.name || "-";

    const studentMap = new Map<string, Student>();
    [
      ...getApiStudents(sessionAttendance),
      ...getApiStudents(sessionDetail),
      ...getApiStudents(squadStudentsData),
      ...getApiStudents(squadDetailData),
      ...getApiStudents(matchingSession),
      ...getApiStudents(activeObj),
    ].forEach((std) => {
      if (std?.id && !studentMap.has(std.id)) {
        studentMap.set(std.id, std);
      }
    });

    return {
      id: String(id),
      ku,
      teamName: resolved.teamName || base?.teamName || "",
      shortName,
      name,
      ageCategory: base?.ageCategory || (ku !== "-" ? `Kelompok Usia ${ku}` : "-"),
      schedule: activeObj?.time || activeObj?.schedule || base?.schedule || "-",
      field: activeObj?.location || activeObj?.field || base?.field || "-",
      headCoach: activeObj?.coach || base?.headCoach || "-",
      students: Array.from(studentMap.values()),
    };
  }, [
    isStaff,
    selectedSquadId,
    requestedSessionId,
    availableSquads,
    squadDetailData,
    squadStudentsData,
    sessionAttendance,
    sessionDetail,
    matchingSession,
    requestedSessionDetail,
    allSquadSources,
    coachProfile,
    ageClassMap,
  ]);

  useEffect(() => {
    if (isClassModalOpen) {
      if (currentSquad.ku && currentSquad.ku !== "-") {
        setKuFilter(currentSquad.ku);
      } else {
        setKuFilter("ALL");
      }
    }
  }, [isClassModalOpen, currentSquad.ku]);

  const currentRecordKey = useMemo(
    () => getStorageKey(selectedDate, currentSquad.id, sessionId),
    [selectedDate, currentSquad.id, sessionId]
  );

  useEffect(() => {
    if (currentSquad.id && selectedDate) {
      const saved = loadSavedAttendance(selectedDate, currentSquad.id, sessionId);
      if (Object.keys(saved).length > 0) {
        setAttendanceRecords((prev) => ({
          ...prev,
          [currentRecordKey]: { ...saved, ...(prev[currentRecordKey] || {}) },
        }));
      }
    }
  }, [currentRecordKey, selectedDate, currentSquad.id, sessionId]);

  useEffect(() => {
    if (currentSquad.id) {
      const apiRecords = {
        ...getAttendanceRecordMap(matchingSession),
        ...getAttendanceRecordMap(sessionDetail),
        ...getAttendanceRecordMap(sessionAttendance),
      };
      if (Object.keys(apiRecords).length > 0) {
        setAttendanceRecords((prev) => {
          const merged = { ...(prev[currentRecordKey] || {}), ...apiRecords };
          saveAttendanceToStorage(selectedDate, currentSquad.id, sessionId, merged);
          return { ...prev, [currentRecordKey]: merged };
        });
      }
    }
  }, [
    sessionAttendance,
    sessionDetail,
    matchingSession,
    currentRecordKey,
    selectedDate,
    currentSquad.id,
    sessionId,
  ]);

  const currentAttendance = useMemo(() => {
    const serverMap = {
      ...getAttendanceRecordMap(matchingSession),
      ...getAttendanceRecordMap(sessionDetail),
      ...getAttendanceRecordMap(sessionAttendance),
    };
    const localMap =
      attendanceRecords[currentRecordKey] ||
      (typeof window !== "undefined"
        ? loadSavedAttendance(selectedDate, currentSquad.id, sessionId)
        : {});
    return {
      ...localMap,
      ...serverMap,
      ...(attendanceRecords[currentRecordKey] || {}),
    };
  }, [
    attendanceRecords,
    currentRecordKey,
    sessionAttendance,
    sessionDetail,
    matchingSession,
    selectedDate,
    currentSquad.id,
    sessionId,
  ]);

  const presentCount = Object.values(currentAttendance).filter((s) => s === "Hadir").length;
  const absentCount = Object.values(currentAttendance).filter((s) => s && s !== "Hadir").length;

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return currentSquad.students;
    return currentSquad.students.filter(
      (s) => s.name.toLowerCase().includes(q) || s.nisn.includes(q)
    );
  }, [currentSquad.students, searchQuery]);

  const handleSetStatus = async (studentId: string, status: AttendanceStatus) => {
    if (!isSessionOpened) {
      toast.warning("Sesi Belum Dibuka", {
        description: "Buka sesi latihan terlebih dahulu sebelum mengisi kehadiran siswa.",
      });
      return;
    }

    if (isSessionClosed) {
      toast.error("Sesi telah selesai atau ditutup. Absensi tidak dapat diubah.");
      return;
    }

    const next = currentAttendance[studentId] === status ? null : status;
    const updatedSquadRecords = { ...(attendanceRecords[currentRecordKey] || {}) };
    if (next === null) {
      delete updatedSquadRecords[studentId];
    } else {
      updatedSquadRecords[studentId] = next;
    }

    setAttendanceRecords((prev) => ({ ...prev, [currentRecordKey]: updatedSquadRecords }));
    saveAttendanceToStorage(selectedDate, currentSquad.id, sessionId, updatedSquadRecords);

    if (sessionId) {
      try {
        if (isStaff) {
          await updateEmployeeSessionAttendance.mutateAsync({
            sessionId,
            studentId,
            status: toApiAttendanceStatus(next),
          });
        } else {
          await updateCoachSessionAttendance.mutateAsync({
            sessionId,
            studentId,
            status: toApiAttendanceStatus(next),
          });
        }
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Gagal memperbarui absensi siswa di server."
        );
      }
    }
  };

  const handleSave = async () => {
    if (isSaving) return;

    if (sessionId && !isSessionOpened) {
      toast.warning("Sesi Belum Dibuka", {
        description: "Buka sesi latihan terlebih dahulu sebelum mengisi kehadiran siswa.",
      });
      return;
    }

    if (sessionId && !isCoachAttended) {
      toast.warning("Wajib Absen Masuk", {
        description: "Silakan absen masuk sebelum mengisi kehadiran siswa.",
        action: {
          label: "Absen Masuk",
          onClick: () => router.push(`/pelatih/absen-masuk?sessionId=${sessionId}`),
        },
        duration: 4000,
      });
      return;
    }

    setIsSaving(true);
    try {
      saveAttendanceToStorage(selectedDate, currentSquad.id, sessionId, currentAttendance);
      if (sessionId && currentSquad.students.length > 0) {
        const promises = currentSquad.students.map(async (student) => {
          const status = currentAttendance[student.id];
          if (status) {
            if (isStaff) {
              return updateEmployeeSessionAttendance.mutateAsync({
                sessionId,
                studentId: student.id,
                status: toApiAttendanceStatus(status),
              });
            }
            return updateCoachSessionAttendance.mutateAsync({
              sessionId,
              studentId: student.id,
              status: toApiAttendanceStatus(status),
            });
          }
        });
        await Promise.allSettled(promises);
      }
      toast.success(
        `Absensi ${currentSquad.shortName} (${currentSquad.students.length} Pemain) Berhasil Disimpan!`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menyimpan absensi");
    } finally {
      setIsSaving(false);
    }
  };

  const kuOptions = useMemo(() => {
    const list = ["ALL"];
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
        const rawName = ac?.name || ac?.title || ac?.code || (ac?.age ? `U ${ac.age}` : "");
        if (rawName) {
          const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
          if (formatted && !seen.has(formatted)) {
            seen.add(formatted);
            list.push(formatted);
          }
        }
      });
      return list;
    }

    availableSquads.forEach((sq) => {
      if (sq.ku && sq.ku !== "-" && !seen.has(sq.ku)) {
        seen.add(sq.ku);
        list.push(sq.ku);
      }
    });

    return list;
  }, [rawSessionFilters, availableSquads]);

  const modalFilteredSquads = useMemo(() => {
    const q = modalSearch.toLowerCase().trim();
    return availableSquads.filter((sq) => {
      const normSqKu = (sq.ku || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const normFilter = (kuFilter || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const matchKu =
        kuFilter === "ALL" ||
        !kuFilter ||
        kuFilter === "-" ||
        normSqKu === normFilter ||
        (sq.teamName && sq.teamName.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter)) ||
        (sq.name && sq.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter));

      const matchQ =
        !q ||
        sq.name.toLowerCase().includes(q) ||
        sq.shortName.toLowerCase().includes(q) ||
        sq.teamName.toLowerCase().includes(q) ||
        sq.headCoach.toLowerCase().includes(q) ||
        sq.ku.toLowerCase().includes(q);

      return matchKu && matchQ;
    });
  }, [availableSquads, kuFilter, modalSearch]);

  const { activeScheduledDates, endedScheduledDates, scheduledDates } = useMemo(() => {
    return calculateScheduledDates(
      activeSessions,
      selectedSquadId,
      availableSquads,
      isStaff,
      requestedSessionDetail,
      todayIso
    );
  }, [activeSessions, selectedSquadId, availableSquads, isStaff, requestedSessionDetail, todayIso]);

  const todayFormatted = useMemo(() => {
    return formatDateToIndonesian(selectedDate);
  }, [selectedDate]);

  const handleOpenSquadModal = () => {
    setKuFilter(currentSquad.ku && currentSquad.ku !== "-" ? currentSquad.ku : "ALL");
    setIsClassModalOpen(true);
  };

  const handleCheckInCoach = () => {
    if (sessionId) {
      router.push(`/pelatih/absen-masuk?sessionId=${sessionId}`);
    }
  };

  return {
    router,
    goBack,
    selectedDate,
    setSelectedDate,
    selectedSquadId,
    setSelectedSquadId,
    isClassModalOpen,
    setIsClassModalOpen,
    isCalendarOpen,
    setIsCalendarOpen,
    modalSearch,
    setModalSearch,
    searchQuery,
    setSearchQuery,
    isSaving,
    isStaff,
    requestedSessionId,
    todayFormatted,
    currentSquad,
    sessionId,
    scheduledDates,
    activeScheduledDates,
    endedScheduledDates,
    presentCount,
    absentCount,
    filteredStudents,
    currentAttendance,
    isSessionClosed,
    isCoachAttended,
    isSessionOpened,
    isOpeningSession,
    handleOpenSession,
    isDataLoading,
    kuFilter,
    setKuFilter,
    kuOptions,
    modalFilteredSquads,
    availableSquads,
    handleSetStatus,
    handleSave,
    handleOpenSquadModal,
    handleCheckInCoach,
  };
}
