"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, CalendarDays, Users } from "lucide-react";
import { toast } from "sonner";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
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
import {
  type AttendanceStatus,
  type Student,
  type SquadItem,
} from "@/lib/api/coach/coach-attendance.types";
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
  isSessionMatchingSquad,
  isUuid,
} from "@/lib/api/coach/coach-attendance.utils";
import { AttendanceHeader } from "./_components/attendance-header";
import { AttendanceSummaryStats } from "./_components/attendance-summary-stats";
import { AttendanceStudentCard } from "./_components/attendance-student-card";
import { AttendanceFloatingBar } from "./_components/attendance-floating-bar";
import { AttendanceSquadModal } from "./_components/attendance-squad-modal";

export type { AttendanceStatus, Student, SquadItem };

function AttendanceContent() {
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
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, Record<string, AttendanceStatus>>>({});
  const [isSaving, setIsSaving] = useState(false);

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
        const rawName = ac?.name || ac?.title || ac?.code || (ac?.age ? `U-${ac.age}` : "");
        if (ac?.id && rawName) {
          map.set(String(ac.id), formatKelompokUsia(String(rawName)));
        }
      });
    }

    const coachAny = coachProfile as any;
    const userAny = user as any;
    const allSources = [
      ...(Array.isArray(employeeSquads) ? employeeSquads : []),
      ...(Array.isArray(coachAny?.teams) ? coachAny.teams : []),
      ...(Array.isArray(coachAny?.squads) ? coachAny.squads : []),
      ...(Array.isArray(userAny?.teams) ? userAny.teams : []),
      ...(Array.isArray(userAny?.squads) ? userAny.squads : []),
      ...(Array.isArray(apiSquads) ? apiSquads : []),
    ];

    allSources.forEach((t: any) => {
      const ageClassName =
        t?.age_class?.name || t?.age_class?.title || t?.age_class?.code || t?.age_class_name || t?.age_group || t?.kelompok_usia;
      if (ageClassName) {
        const formatted = formatKelompokUsia(String(ageClassName));
        if (t?.age_class_id) map.set(String(t.age_class_id), formatted);
        if (t?.age_class?.id) map.set(String(t.age_class.id), formatted);
      }
    });

    return map;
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
    const rawList = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null) ||
            allSquadSources)
      : (allSquadSources.length > 0 ? allSquadSources : apiSquads);

    if (Array.isArray(rawList) && rawList.length > 0) {
      const map = new Map<string, SquadItem>();
      rawList.forEach((sq: any, idx: number) => {
        const sqAgeClassId = String(sq?.age_class_id || sq?.age_class?.id || "").trim();

        let cleanKu = sqAgeClassId ? ageClassMap.get(sqAgeClassId) : undefined;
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
          "-";

        const scheduleStr =
          sq?.schedule ||
          sq?.training_schedule ||
          sq?.days_schedule ||
          "-";

        const id = String(sq.id || sq.squad_id || `sq-${idx}`);
        map.set(id, {
          id,
          ku: cleanKu || "-",
          ageClassId: sqAgeClassId || undefined,
          age_class_id: sqAgeClassId || undefined,
          teamName,
          shortName: sq?.short_name || teamName,
          name: sq?.name || teamName,
          ageCategory:
            sq?.age_category ||
            sq?.age_class?.description ||
            sq?.description ||
            (cleanKu ? `Kelompok Usia ${cleanKu}` : "-"),
          schedule: scheduleStr,
          field: sq?.field || sq?.location || "-",
          headCoach: coachName,
          students: Array.isArray(sq?.students) ? sq.students : [],
        });
      });

      return Array.from(map.values());
    }

    return [];
  }, [isStaff, employeeSquads, rawSessionFilters, allSquadSources, apiSquads, ageClassMap]);

  useEffect(() => {
    if (!selectedSquadId && availableSquads.length > 0) {
      const q = searchParams.get("kelas");
      if (q) {
        const match = availableSquads.find((s) => s.id.toLowerCase() === q.toLowerCase() || s.ku.toLowerCase().includes(q.toLowerCase()));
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
    const params: Record<string, any> = {};

    let resolvedAgeClassId: string | number | undefined = undefined;
    let resolvedSquadId: string | number | undefined = undefined;

    if (selectedSquadId && selectedSquadId !== "ALL") {
      const found = availableSquads.find((s) => String(s.id) === String(selectedSquadId));
      if (found) {
        if (isUuid(found.id) || (!isNaN(Number(found.id)) && Number(found.id) > 0)) {
          resolvedSquadId = found.id;
        }
        const aId = found.ageClassId || found.age_class_id;
        if (aId && (isUuid(String(aId)) || (!isNaN(Number(aId)) && Number(aId) > 0))) {
          resolvedAgeClassId = aId;
        }
      } else if (isUuid(selectedSquadId) || (!isNaN(Number(selectedSquadId)) && Number(selectedSquadId) > 0)) {
        resolvedSquadId = selectedSquadId;
      }
    }

    if (resolvedAgeClassId) {
      params.age_class_id = resolvedAgeClassId;
    }
    if (resolvedSquadId) {
      params.squad_id = resolvedSquadId;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  }, [selectedSquadId, availableSquads]);

  const { data: apiSchedulesData, isLoading: isCoachSchedulesLoading } = useCoachSchedules(sessionQueryParams, { enabled: !isStaff });
  const { data: coachSessionsData } = useCoachSessions(undefined, { enabled: !isStaff });
  const { data: employeeSessionsData, isLoading: isEmployeeSessionsLoading } = useEmployeeSessions(sessionQueryParams, { enabled: isStaff });

  const activeSessions = useMemo(() => {
    const sources = isStaff
      ? [employeeSessionsData, apiSchedulesData, rawSessionFilters]
      : [coachSessionsData, apiSchedulesData, rawSessionFilters];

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
    if (isStaff && !selectedSquadId && !requestedSessionId) {
      return null;
    }

    const selSquad = availableSquads.find((sq) => String(sq.id) === String(selectedSquadId)) || null;

    if (Array.isArray(activeSessions) && activeSessions.length > 0) {
      const onDate = activeSessions.filter((s: any) => extractSessionDate(s) === selectedDate);
      if (onDate.length > 0) {
        if (selectedSquadId || selSquad?.id) {
          const bySquad = onDate.find((s: any) => isSessionMatchingSquad(s, selSquad, selectedSquadId));
          return bySquad || null;
        }
        return isStaff ? null : onDate[0];
      }
    }

    if (requestedSessionId && requestedSessionDetail) {
      const reqDate = extractSessionDate(requestedSessionDetail);
      if (!reqDate || reqDate === selectedDate) return requestedSessionDetail;
    }

    return null;
  }, [activeSessions, requestedSessionId, requestedSessionDetail, selectedDate, selectedSquadId, availableSquads, isStaff]);

  const sessionId = matchingSession?.id ? String(matchingSession.id) : (requestedSessionId ? String(requestedSessionId) : null);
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
    return checkSessionClosed(sessionDetail, sessionAttendance, matchingSession, requestedSessionDetail, selectedDate, todayIso);
  }, [selectedDate, todayIso, sessionId, sessionDetail, sessionAttendance, matchingSession, requestedSessionDetail]);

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
      (targetAgeClassId ? availableSquads.find((s) => String(s.age_class_id) === String(targetAgeClassId) || String(s.ageClassId) === String(targetAgeClassId)) : null) ||
      (!isStaff ? availableSquads[0] : null);

    const id = targetSquadId || base?.id || "";
    const ku = (resolved.ku && resolved.ku !== "-") ? resolved.ku : ((base?.ku && base.ku !== "-") ? base.ku : "-");
    const shortName = resolved.shortName && resolved.shortName !== "-" ? resolved.shortName : (base?.shortName || resolved.name || base?.name || "-");
    const name = resolved.name && resolved.name !== "-" ? resolved.name : (base?.name || "-");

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
  }, [isStaff, selectedSquadId, requestedSessionId, availableSquads, squadDetailData, squadStudentsData, sessionAttendance, sessionDetail, matchingSession, requestedSessionDetail, allSquadSources, coachProfile, ageClassMap]);

  const [kuFilter, setKuFilter] = useState<string>("ALL");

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
  }, [sessionAttendance, sessionDetail, matchingSession, currentRecordKey, selectedDate, currentSquad.id, sessionId]);

  const currentAttendance = useMemo(() => {
    const serverMap = {
      ...getAttendanceRecordMap(matchingSession),
      ...getAttendanceRecordMap(sessionDetail),
      ...getAttendanceRecordMap(sessionAttendance),
    };
    const localMap = attendanceRecords[currentRecordKey] || (typeof window !== "undefined" ? loadSavedAttendance(selectedDate, currentSquad.id, sessionId) : {});
    return {
      ...localMap,
      ...serverMap,
      ...(attendanceRecords[currentRecordKey] || {}),
    };
  }, [attendanceRecords, currentRecordKey, sessionAttendance, sessionDetail, matchingSession, selectedDate, currentSquad.id, sessionId]);

  const presentCount = Object.values(currentAttendance).filter((s) => s === "Hadir").length;
  const absentCount = Object.values(currentAttendance).filter((s) => s && s !== "Hadir").length;

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return currentSquad.students;
    return currentSquad.students.filter((s) => s.name.toLowerCase().includes(q) || s.nisn.includes(q));
  }, [currentSquad.students, searchQuery]);

  const handleSetStatus = async (studentId: string, status: AttendanceStatus) => {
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
        toast.error(err instanceof Error ? err.message : "Gagal memperbarui absensi siswa di server.");
      }
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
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
      toast.success(`Absensi ${currentSquad.shortName} (${currentSquad.students.length} Pemain) Berhasil Disimpan!`);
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
    const active: Date[] = [];
    const ended: Date[] = [];
    const all: Date[] = [];
    const seenActive = new Set<string>();
    const seenEnded = new Set<string>();
    const seenAll = new Set<string>();

    const selSquad = availableSquads.find((sq) => String(sq.id) === String(selectedSquadId)) || null;

    const processSession = (s: any) => {
      const dStr = extractSessionDate(s);
      if (!dStr) return;

      const parts = dStr.split("-").map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) return;

      const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);

      if (!seenAll.has(dStr)) {
        seenAll.add(dStr);
        all.push(dateObj);
      }

      const rawStatus = String(s?.status?.name || s?.status?.value || s?.status || s?.session_status || "").toLowerCase().trim();
      const isCompletedOrClosed =
        rawStatus === "completed" ||
        rawStatus === "selesai" ||
        rawStatus === "cancelled" ||
        rawStatus === "dibatalkan" ||
        Boolean(s?.attendance_closed_at) ||
        Boolean(s?.is_completed) ||
        Boolean(s?.is_closed);

      const isPastDate = dStr < todayIso;

      if (isCompletedOrClosed || isPastDate) {
        if (!seenEnded.has(dStr)) {
          seenEnded.add(dStr);
          ended.push(dateObj);
        }
      } else {
        if (!seenActive.has(dStr)) {
          seenActive.add(dStr);
          active.push(dateObj);
        }
      }
    };

    if (Array.isArray(activeSessions)) {
      activeSessions.forEach((s: any) => {
        if (selectedSquadId || selSquad?.id) {
          if (!isSessionMatchingSquad(s, selSquad, selectedSquadId)) {
            return;
          }
        } else if (isStaff) {
          return;
        }

        processSession(s);
      });
    }

    if (requestedSessionDetail) {
      processSession(requestedSessionDetail);
    }

    return {
      activeScheduledDates: active,
      endedScheduledDates: ended,
      scheduledDates: all,
    };
  }, [activeSessions, selectedSquadId, availableSquads, isStaff, requestedSessionDetail, todayIso]);

  const todayFormatted = useMemo(() => {
    if (!selectedDate) return "-";
    const parts = selectedDate.split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return "-";
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
  }, [selectedDate]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-36 select-none font-sans">
      {/* 1. TACTICAL HEADER */}
      <AttendanceHeader
        onBack={goBack}
        isStaff={isStaff}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        isCalendarOpen={isCalendarOpen}
        setIsCalendarOpen={setIsCalendarOpen}
        todayFormatted={todayFormatted}
        currentSquad={currentSquad}
        sessionId={sessionId}
        scheduledDates={scheduledDates}
        activeScheduledDates={activeScheduledDates}
        endedScheduledDates={endedScheduledDates}
        onOpenSquadModal={() => {
          setKuFilter(currentSquad.ku && currentSquad.ku !== "-" ? currentSquad.ku : "ALL");
                  setIsClassModalOpen(true);
                }}
      />

      {/* 2. SUMMARY STATS */}
      <AttendanceSummaryStats presentCount={presentCount} absentCount={absentCount} />

      {/* 3. SEARCH BAR */}
      <div className="px-5 mb-5 relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-8 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          placeholder={`Cari nama pemain di ${currentSquad.shortName}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3.5 bg-white border border-slate-200/80 rounded-2xl text-[13px] font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
        />
      </div>

      {/* 4. STUDENT ATTENDANCE LIST */}
      <div className="px-5 space-y-3">
        {isDataLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs animate-pulse">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-slate-100" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-slate-100 rounded w-1/3" />
                    <div className="h-2.5 bg-slate-100 rounded w-1/4" />
                  </div>
                    </div>
                <div className="h-10 bg-slate-100 rounded-xl" />
                  </div>
            ))}
                </div>
        ) : isStaff && !selectedSquadId && !requestedSessionId ? (
          <div className="py-12 text-center bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 border border-blue-100">
              <Users className="w-7 h-7" />
              </div>
            <h3 className="text-sm font-bold text-slate-800">Pilih Kelas / Tim Terlebih Dahulu</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
              Silakan pilih kelompok usia atau tim di atas untuk menampilkan daftar siswa dan mengelola absensi.
            </p>
                <button
              type="button"
              onClick={() => setIsClassModalOpen(true)}
              className="mt-4 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer inline-flex items-center space-x-1.5"
            >
              <Users className="w-4 h-4" />
              <span>Pilih Kelas / Tim</span>
                </button>
              </div>
        ) : !sessionId ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <CalendarDays className="w-7 h-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Tidak Ada Sesi Latihan</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
              Tidak ditemukan jadwal sesi absensi pada tanggal <span className="font-semibold text-slate-700">{todayFormatted}</span>. Silakan pilih tanggal lain di atas.
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">{searchQuery ? "Pemain Tidak Ditemukan" : "Belum Ada Data Siswa"}</p>
            <p className="text-xs text-slate-400 mt-1">
              {searchQuery ? `Tidak ada data pemain untuk kata kunci "${searchQuery}".` : `Belum ada siswa yang terdaftar pada sesi ini.`}
            </p>
          </div>
        ) : (
          filteredStudents.map((std) => (
            <AttendanceStudentCard
              key={std.id}
              student={std}
              currentStatus={currentAttendance[std.id]}
              isSessionClosed={isSessionClosed}
              onSetStatus={handleSetStatus}
            />
          ))
        )}
      </div>

      {/* 5. FLOATING SAVE BUTTON */}
      {sessionId && filteredStudents.length > 0 && !isSessionClosed && (
        <AttendanceFloatingBar
          totalStudents={currentSquad.students.length}
          attendedCount={Object.keys(currentAttendance).length}
          isSaving={isSaving}
          squadShortName={currentSquad.shortName}
          onSave={handleSave}
        />
      )}

      {/* 6. BOTTOM SHEET PEMILIHAN TIM (STAFF ONLY) */}
      <AttendanceSquadModal
        isOpen={isStaff && isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        selectedSquadId={selectedSquadId}
        onSelectSquad={setSelectedSquadId}
        kuFilter={kuFilter}
        onSelectKuFilter={setKuFilter}
        kuOptions={kuOptions}
        modalSearch={modalSearch}
        onChangeModalSearch={setModalSearch}
        filteredSquads={modalFilteredSquads}
        totalSquadsCount={availableSquads.length}
      />
    </div>
  );
}

export default function TeacherAttendancePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400 text-xs">Memuat halaman absensi...</div>}>
      <AttendanceContent />
    </Suspense>
  );
}
