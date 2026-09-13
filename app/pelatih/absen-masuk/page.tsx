"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { schedulesService } from "@/lib/api/schedules/schedules.service";
import {
  useCoachSessions,
  useCoachCheckOut,
  useCoachSessionDetail,
  useCoachSessionAttendance,
  useCoachAttendanceHistory,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeSessions,
  useEmployeeSessionDetail,
  useEmployeeCheckOut,
  useEmployeeTodayAttendance,
  useEmployeeAttendanceHistory,
} from "@/lib/api/employee/use-employee";
import type { CoachSessionItem, EmployeeTodayAttendanceData } from "@/lib/api/coach/coach-checkin.types";
import {
  checkItemPresent,
  checkItemCheckedOut,
  loadStorageSet,
  saveStorageSet,
  getCurrentGpsPosition,
  formatAttendanceErrorMessage,
} from "@/lib/api/coach/coach-checkin.utils";
import { AbsenHeader } from "./_components/absen-header";
import { AbsenActionCard } from "./_components/absen-action-card";
import { AbsenCalendarSummary } from "./_components/absen-calendar-summary";

/**
 * Utility helper to extract year, month (0-indexed), and day safely
 * without UTC/local timezone shifts
 */
function parseDateParts(dStr: any): { year: number; month: number; day: number } | null {
  if (!dStr) return null;
  const str = String(dStr).trim();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return {
      year: parseInt(match[1], 10),
      month: parseInt(match[2], 10) - 1, // 0-indexed month
      day: parseInt(match[3], 10),
    };
  }
  const d = new Date(str);
  if (isNaN(d.getTime())) return null;
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    day: d.getDate(),
  };
}

function CoachAttendanceDashboardContent() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const searchParams = useSearchParams();

  const urlSessionId =
    searchParams.get("sessionId") ||
    searchParams.get("checkedIn") ||
    searchParams.get("checkedOut");
  const checkedInParam = searchParams.get("checkedIn");
  const checkedOutParam = searchParams.get("checkedOut");

  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const [time, setTime] = useState(new Date());
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(() => urlSessionId || null);
  const [selectedDay, setSelectedDay] = useState<number | null>(() => new Date().getDate());
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Queries & Mutations (Strictly actor-scoped to prevent 403 Forbidden errors)
  const {
    data: rawCoachSessions,
    isLoading: isLoadingCoachSessions,
    refetch: refetchCoachSessions,
  } = useCoachSessions({ enabled: !isEmployee });

  const {
    data: rawEmployeeSessions,
    isLoading: isLoadingEmployeeSessions,
    refetch: refetchEmployeeSessions,
  } = useEmployeeSessions(undefined, { enabled: isEmployee });

  const checkOutMutation = useCoachCheckOut();
  const employeeCheckOutMutation = useEmployeeCheckOut();
  const { data: rawEmployeeToday, refetch: refetchEmployeeToday } = useEmployeeTodayAttendance({ enabled: isEmployee });
  const { data: rawEmployeeHistory, refetch: refetchEmployeeHistory } = useEmployeeAttendanceHistory(undefined, { enabled: isEmployee });

  const isLoadingSessions = isEmployee ? isLoadingEmployeeSessions : isLoadingCoachSessions;

  // Today ISO date (YYYY-MM-DD)
  const todayIso = useMemo(() => {
    const y = time.getFullYear();
    const m = String(time.getMonth() + 1).padStart(2, "0");
    const d = String(time.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [time]);

  // Selected date ISO string (YYYY-MM-DD)
  const selectedDateStr = useMemo(() => {
    if (!selectedDay) return todayIso;
    const y = calendarDate.getFullYear();
    const m = String(calendarDate.getMonth() + 1).padStart(2, "0");
    const d = String(selectedDay).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [selectedDay, calendarDate, todayIso]);

  // Formatted string for selected date
  const formattedSelectedDate = useMemo(() => {
    const parts = parseDateParts(selectedDateStr);
    if (!parts) return "";
    const d = new Date(parts.year, parts.month, parts.day);
    return d.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [selectedDateStr]);

  // Date comparison & attendance eligibility validation
  const isDateToday = selectedDateStr === todayIso;
  const isDatePast = selectedDateStr < todayIso;
  const isDateFuture = selectedDateStr > todayIso;

  const selectedDateDayOfWeek = useMemo(() => {
    const parts = parseDateParts(selectedDateStr);
    if (!parts) return new Date().getDay();
    return new Date(parts.year, parts.month, parts.day).getDay(); // 0: Sunday, 6: Saturday
  }, [selectedDateStr]);
  const isWeekend = selectedDateDayOfWeek === 0 || selectedDateDayOfWeek === 6;

  const { canDoAttendance, restrictionReason } = useMemo(() => {
    if (isDatePast) {
      return {
        canDoAttendance: false,
        restrictionReason: `Tanggal ${formattedSelectedDate} telah terlewat. Absensi hanya dapat dilakukan pada hari H jadwal aktif.`,
      };
    }
    if (isDateFuture) {
      return {
        canDoAttendance: false,
        restrictionReason: `Jadwal tanggal ${formattedSelectedDate} belum dimulai. Absensi hanya dibuka pada tanggal sesi/hari kerja aktif.`,
      };
    }
    if (isEmployee && isWeekend) {
      return {
        canDoAttendance: false,
        restrictionReason: "Hari ini adalah libur akhir pekan (Sabtu/Minggu). Presensi pegawai hanya aktif pada hari kerja (Senin - Jumat).",
      };
    }
    return { canDoAttendance: true, restrictionReason: null };
  }, [isDatePast, isDateFuture, isEmployee, isWeekend, formattedSelectedDate]);

  // Local storage tracking state
  const [checkedInSessions, setCheckedInSessions] = useState<Set<string>>(() =>
    loadStorageSet("ssb_coach_checked_in_sessions")
  );
  const [checkedOutSessions, setCheckedOutSessions] = useState<Set<string>>(() =>
    loadStorageSet("ssb_coach_checked_out_sessions")
  );
  const [employeeCheckedInDates, setEmployeeCheckedInDates] = useState<Set<string>>(() =>
    loadStorageSet("ssb_employee_checked_in")
  );
  const [employeeCheckedOutDates, setEmployeeCheckedOutDates] = useState<Set<string>>(() =>
    loadStorageSet("ssb_employee_checked_out")
  );

  // Synchronize URL search params (after camera check-in / check-out)
  useEffect(() => {
    if (checkedInParam) {
      if (isEmployee) {
        const dateKey = checkedInParam === "today" ? todayIso : String(checkedInParam);
        setEmployeeCheckedInDates((prev) => {
          const next = new Set(prev).add(dateKey);
          saveStorageSet("ssb_employee_checked_in", next);
          return next;
        });
      } else {
        const sid = String(checkedInParam);
        setCheckedInSessions((prev) => {
          const next = new Set(prev).add(sid);
          saveStorageSet("ssb_coach_checked_in_sessions", next);
          return next;
        });
        setSelectedSessionId(sid);
      }
    }
    if (checkedOutParam) {
      if (isEmployee) {
        const dateKey = checkedOutParam === "today" ? todayIso : String(checkedOutParam);
        setEmployeeCheckedOutDates((prev) => {
          const next = new Set(prev).add(dateKey);
          saveStorageSet("ssb_employee_checked_out", next);
          return next;
        });
      } else {
        const sid = String(checkedOutParam);
        setCheckedOutSessions((prev) => {
          const next = new Set(prev).add(sid);
          saveStorageSet("ssb_coach_checked_out_sessions", next);
          return next;
        });
        setSelectedSessionId(sid);
      }
    }
  }, [checkedInParam, checkedOutParam, isEmployee, todayIso]);

  // Live timer tick
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const formattedDate = time.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Unified sessions list
  const sessions: CoachSessionItem[] = useMemo(() => {
    const raw = isEmployee ? rawEmployeeSessions : rawCoachSessions;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray((raw as any).data)) return (raw as any).data;
    if (Array.isArray((raw as any).items)) return (raw as any).items;
    if (Array.isArray((raw as any)?.data?.items)) return (raw as any).data.items;
    if (Array.isArray((raw as any)?.data?.sessions)) return (raw as any).data.sessions;
    if (Array.isArray((raw as any)?.data?.data)) return (raw as any).data.data;
    return [];
  }, [isEmployee, rawEmployeeSessions, rawCoachSessions]);

  // Sessions on the selected date
  const sessionsOnSelectedDate = useMemo(() => {
    return sessions.filter((s: any) => {
      const parts = parseDateParts(s.session_date || s.date || s.start_time);
      if (!parts) return false;
      const dStr = `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
      return dStr === selectedDateStr;
    });
  }, [sessions, selectedDateStr]);

  // Active or selected session
  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = sessions.find((s) => String(s.id) === String(selectedSessionId));
      if (found) return found;
    }
    if (sessionsOnSelectedDate.length > 0) return sessionsOnSelectedDate[0];

    if (!isDateToday) return null;

    const upcoming = sessions.filter((s: any) => {
      const parts = parseDateParts(s.session_date || s.date || s.start_time);
      if (!parts) return false;
      const dStr = `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
      return dStr >= todayIso;
    });
    return upcoming.length > 0 ? upcoming[0] : sessions[0] || null;
  }, [sessions, selectedSessionId, sessionsOnSelectedDate, isDateToday, todayIso]);

  const activeSessionId = activeSession?.id ? String(activeSession.id) : null;
  const { data: coachSessionDetail, refetch: refetchCoachSessionDetail } = useCoachSessionDetail(activeSessionId, { enabled: !isEmployee && Boolean(activeSessionId) });
  const { data: coachSessionAttendance, refetch: refetchCoachSessionAttendance } = useCoachSessionAttendance(activeSessionId, { enabled: !isEmployee && Boolean(activeSessionId) });
  const { data: coachAttendanceHistory, refetch: refetchCoachAttendanceHistory } = useCoachAttendanceHistory({ enabled: !isEmployee });
  const { refetch: refetchEmployeeSessionDetail } = useEmployeeSessionDetail(activeSessionId, { enabled: isEmployee && Boolean(activeSessionId) });

  const employeeTodayData: EmployeeTodayAttendanceData | null = useMemo(() => {
    if (!rawEmployeeToday) return null;
    if (typeof rawEmployeeToday === "object" && "data" in rawEmployeeToday && rawEmployeeToday.data) {
      return rawEmployeeToday.data;
    }
    return rawEmployeeToday;
  }, [rawEmployeeToday]);

  const employeeHasCheckedIn = useMemo(() => {
    if (!employeeTodayData || typeof employeeTodayData !== "object") return false;
    if (employeeTodayData.check_in_at || employeeTodayData.checked_in_at) return true;
    const status = String(
      employeeTodayData.status ||
      employeeTodayData.attendance_status ||
      employeeTodayData.presence_status ||
      ""
    ).toLowerCase().trim();
    if (["present", "hadir", "checked_in", "completed", "attended", "checkedin"].includes(status)) {
      return true;
    }
    return Boolean(
      employeeTodayData.selfie ||
      employeeTodayData.photo ||
      employeeTodayData.image ||
      employeeTodayData.is_checked_in ||
      employeeTodayData.has_checked_in
    );
  }, [employeeTodayData]);

  const employeeHasCheckedOut = useMemo(() => {
    if (!employeeTodayData || typeof employeeTodayData !== "object") return false;
    if (employeeTodayData.check_out_at || employeeTodayData.checked_out_at) return true;
    const status = String(
      employeeTodayData.status ||
      employeeTodayData.attendance_status ||
      ""
    ).toLowerCase().trim();
    if (["completed", "closed", "checked_out", "checkedout", "selesai"].includes(status)) {
      return true;
    }
    return Boolean(employeeTodayData.is_checked_out || employeeTodayData.has_checked_out);
  }, [employeeTodayData]);

  const employeeHistoryList = useMemo(() => {
    if (!rawEmployeeHistory) return [];
    if (Array.isArray(rawEmployeeHistory)) return rawEmployeeHistory;
    if (Array.isArray((rawEmployeeHistory as any).data)) return (rawEmployeeHistory as any).data;
    if (Array.isArray((rawEmployeeHistory as any).items)) return (rawEmployeeHistory as any).items;
    if (Array.isArray((rawEmployeeHistory as any)?.data?.items)) return (rawEmployeeHistory as any).data.items;
    if (Array.isArray((rawEmployeeHistory as any)?.data?.attendances)) return (rawEmployeeHistory as any).data.attendances;
    if (Array.isArray((rawEmployeeHistory as any)?.data?.data)) return (rawEmployeeHistory as any).data.data;
    return [];
  }, [rawEmployeeHistory]);

  // Refetch latest attendance data on mount
  useEffect(() => {
    if (isEmployee) {
      refetchEmployeeSessions();
      refetchEmployeeToday();
      refetchEmployeeHistory();
      if (activeSessionId) {
        refetchEmployeeSessionDetail();
      }
    } else {
      refetchCoachSessions();
      if (activeSessionId) {
        refetchCoachSessionDetail();
        refetchCoachSessionAttendance();
      }
      refetchCoachAttendanceHistory();
    }
  }, [isEmployee, activeSessionId, refetchEmployeeSessions, refetchEmployeeToday, refetchEmployeeHistory, refetchEmployeeSessionDetail, refetchCoachSessions, refetchCoachSessionDetail, refetchCoachSessionAttendance, refetchCoachAttendanceHistory]);

  // Is checked in state for the selected date
  const isCheckedIn = useMemo(() => {
    if (isEmployee) {
      if (isDateToday && (employeeHasCheckedIn || checkedInParam === "today")) return true;
      if (employeeCheckedInDates.has(selectedDateStr)) return true;
      return employeeHistoryList.some((att: any) => {
        const dateStr = att.date || att.attendance_date || att.session_date || att.check_in_at || att.created_at;
        const parts = parseDateParts(dateStr);
        if (!parts) return false;
        const dStr = `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
        return dStr === selectedDateStr && (att.status === "present" || att.status === "completed" || Boolean(att.check_in_at));
      });
    }

    if (!activeSession) return false;
    const sid = String(activeSession.id);
    if (checkedInSessions.has(sid)) return true;

    const inspectTarget = (target: any): boolean => {
      if (!target || typeof target !== "object") return false;
      if (checkItemPresent(target)) return true;
      if (Array.isArray(target.attendance) && target.attendance.some(checkItemPresent)) return true;
      if (target.attendance && typeof target.attendance === "object" && checkItemPresent(target.attendance)) return true;
      if (Array.isArray(target.attendances) && target.attendances.some(checkItemPresent)) return true;
      if (target.attendances && typeof target.attendances === "object" && checkItemPresent(target.attendances)) return true;
      if (Array.isArray(target.coach_attendance) && target.coach_attendance.some(checkItemPresent)) return true;
      if (target.coach_attendance && typeof target.coach_attendance === "object" && checkItemPresent(target.coach_attendance)) return true;
      if (Array.isArray(target.coach_attendances) && target.coach_attendances.some(checkItemPresent)) return true;
      if (target.my_attendance && checkItemPresent(target.my_attendance)) return true;
      if (target.user_attendance && checkItemPresent(target.user_attendance)) return true;
      if (target.coach && typeof target.coach === "object") {
        if (checkItemPresent(target.coach)) return true;
        if (target.coach.attendance && checkItemPresent(target.coach.attendance)) return true;
        if (Array.isArray(target.coach.attendances) && target.coach.attendances.some(checkItemPresent)) return true;
      }
      const status = String(target.status || "").toLowerCase().trim();
      if (["opened", "in_progress", "open", "dibuka"].includes(status)) return true;
      return Boolean(target.attendance_opened_at) && !target.attendance_closed_at;
    };

    if (inspectTarget(activeSession)) return true;
    if (inspectTarget(coachSessionDetail)) return true;
    if (inspectTarget(coachSessionAttendance)) return true;

    if (Array.isArray(coachAttendanceHistory)) {
      const foundInHistory = coachAttendanceHistory.some((att: any) => {
        const attSid = String(att.session_id || att.schedule_id || att.id || "");
        const attDate = att.session_date || att.date || (att.created_at ? att.created_at.slice(0, 10) : "");
        const sessionDate = activeSession.session_date ? activeSession.session_date.slice(0, 10) : "";
        const matchSession = attSid === sid || (Boolean(attDate) && Boolean(sessionDate) && attDate === sessionDate);
        return matchSession && checkItemPresent(att);
      });
      if (foundInHistory) return true;
    }

    return false;
  }, [activeSession, coachSessionDetail, coachSessionAttendance, coachAttendanceHistory, checkedInSessions, isEmployee, employeeHasCheckedIn, employeeCheckedInDates, employeeHistoryList, isDateToday, selectedDateStr, checkedInParam]);

  // Is checked out state for the selected date
  const isCheckedOut = useMemo(() => {
    if (isEmployee) {
      if (isDateToday && (employeeHasCheckedOut || checkedOutParam === "today")) return true;
      if (employeeCheckedOutDates.has(selectedDateStr)) return true;
      return employeeHistoryList.some((att: any) => {
        const dateStr = att.date || att.attendance_date || att.session_date || att.check_out_at || att.created_at;
        const parts = parseDateParts(dateStr);
        if (!parts) return false;
        const dStr = `${parts.year}-${String(parts.month + 1).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
        return dStr === selectedDateStr && (att.status === "completed" || att.status === "closed" || Boolean(att.check_out_at));
      });
    }

    if (!activeSession) return false;
    const sid = String(activeSession.id);
    if (checkedOutSessions.has(sid)) return true;

    const inspectTargetOut = (target: any): boolean => {
      if (!target || typeof target !== "object") return false;
      if (checkItemCheckedOut(target, todayIso)) return true;
      if (Array.isArray(target.attendance) && target.attendance.some((a: any) => checkItemCheckedOut(a, todayIso))) return true;
      if (target.attendance && typeof target.attendance === "object" && checkItemCheckedOut(target.attendance, todayIso)) return true;
      if (Array.isArray(target.attendances) && target.attendances.some((a: any) => checkItemCheckedOut(a, todayIso))) return true;
      if (target.attendances && typeof target.attendances === "object" && checkItemCheckedOut(target.attendances, todayIso)) return true;
      if (Array.isArray(target.coach_attendance) && target.coach_attendance.some((a: any) => checkItemCheckedOut(a, todayIso))) return true;
      if (target.coach_attendance && typeof target.coach_attendance === "object" && checkItemCheckedOut(target.coach_attendance, todayIso)) return true;
      if (Array.isArray(target.coach_attendances) && target.coach_attendances.some((a: any) => checkItemCheckedOut(a, todayIso))) return true;
      if (target.my_attendance && checkItemCheckedOut(target.my_attendance, todayIso)) return true;
      if (target.user_attendance && checkItemCheckedOut(target.user_attendance, todayIso)) return true;
      return Boolean(target.attendance_closed_at) || target.is_completed;
    };

    if (inspectTargetOut(activeSession)) return true;
    if (inspectTargetOut(coachSessionDetail)) return true;
    if (inspectTargetOut(coachSessionAttendance)) return true;

    if (Array.isArray(coachAttendanceHistory)) {
      const foundInHistoryOut = coachAttendanceHistory.some((att: any) => {
        const attSid = String(att.session_id || att.schedule_id || att.id || "");
        const attDate = att.session_date || att.date || (att.created_at ? att.created_at.slice(0, 10) : "");
        const sessionDate = activeSession.session_date ? activeSession.session_date.slice(0, 10) : "";
        const matchSession = attSid === sid || (Boolean(attDate) && Boolean(sessionDate) && attDate === sessionDate);
        return matchSession && checkItemCheckedOut(att, todayIso);
      });
      if (foundInHistoryOut) return true;
    }

    return false;
  }, [activeSession, coachSessionDetail, coachSessionAttendance, coachAttendanceHistory, checkedOutSessions, isEmployee, employeeHasCheckedOut, employeeCheckedOutDates, employeeHistoryList, isDateToday, selectedDateStr, todayIso, checkedOutParam]);

  // Sync to storage when checked in
  useEffect(() => {
    if (isEmployee && isCheckedIn) {
      setEmployeeCheckedInDates((prev) => {
        if (!prev.has(selectedDateStr)) {
          const next = new Set(prev).add(selectedDateStr);
          saveStorageSet("ssb_employee_checked_in", next);
          return next;
        }
        return prev;
      });
    } else if (isCheckedIn && activeSession?.id) {
      const sid = String(activeSession.id);
      setCheckedInSessions((prev) => {
        if (!prev.has(sid)) {
          const next = new Set(prev).add(sid);
          saveStorageSet("ssb_coach_checked_in_sessions", next);
          return next;
        }
        return prev;
      });
    }
  }, [isCheckedIn, activeSession?.id, isEmployee, selectedDateStr]);

  // Sync to storage when checked out
  useEffect(() => {
    if (isEmployee && isCheckedOut) {
      setEmployeeCheckedOutDates((prev) => {
        if (!prev.has(selectedDateStr)) {
          const next = new Set(prev).add(selectedDateStr);
          saveStorageSet("ssb_employee_checked_out", next);
          return next;
        }
        return prev;
      });
    } else if (isCheckedOut && activeSession?.id) {
      const sid = String(activeSession.id);
      setCheckedOutSessions((prev) => {
        if (!prev.has(sid)) {
          const next = new Set(prev).add(sid);
          saveStorageSet("ssb_coach_checked_out_sessions", next);
          return next;
        }
        return prev;
      });
    }
  }, [isCheckedOut, activeSession?.id, isEmployee, selectedDateStr]);

  // Calendar calculations
  const calYear = calendarDate.getFullYear();
  const calMonth = calendarDate.getMonth();
  const monthTitle = calendarDate.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const firstDayIndex = new Date(calYear, calMonth, 1).getDay();
  const mondayOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  const totalDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const daysInMonth = Array.from({ length: totalDaysInMonth }, (_, i) => i + 1);

  const isCurrentMonthNow = time.getFullYear() === calYear && time.getMonth() === calMonth;
  const todayDate = isCurrentMonthNow ? time.getDate() : null;

  const sessionsThisMonth = useMemo(() => {
    return sessions.filter((s: any) => {
      const dateStr = s.session_date || s.date || s.start_time;
      const parts = parseDateParts(dateStr);
      if (!parts) return false;
      return parts.year === calYear && parts.month === calMonth;
    });
  }, [sessions, calYear, calMonth]);

  const presentDays = useMemo(() => {
    const days: number[] = [];
    if (isEmployee) {
      employeeCheckedInDates.forEach((dStr) => {
        const parts = parseDateParts(dStr);
        if (parts && parts.year === calYear && parts.month === calMonth) {
          if (!days.includes(parts.day)) days.push(parts.day);
        }
      });
      employeeHistoryList.forEach((att: any) => {
        const dateStr =
          att.date ||
          att.attendance_date ||
          att.session_date ||
          att.check_in_at ||
          att.created_at;
        const parts = parseDateParts(dateStr);
        if (parts && parts.year === calYear && parts.month === calMonth) {
          if (!days.includes(parts.day)) days.push(parts.day);
        }
      });
      return days;
    }

    sessionsThisMonth.forEach((s: any) => {
      const dateStr = s.session_date || s.date || s.start_time;
      const parts = parseDateParts(dateStr);
      if (!parts || parts.year !== calYear || parts.month !== calMonth) return;
      const dayNum = parts.day;
      const sid = String(s.id);
      const isAttPresent =
        checkItemPresent(s) ||
        s.checked_in_at ||
        s.coach_checked_in_at ||
        s.checked_out_at ||
        s.coach_checked_out_at ||
        s.attendance_status === "present" ||
        s.attendance_status === "completed" ||
        s.status === "completed" ||
        checkedInSessions.has(sid) ||
        checkedOutSessions.has(sid) ||
        (Array.isArray(coachAttendanceHistory) &&
          coachAttendanceHistory.some((att: any) => {
            const attSid = String(att.session_id || att.schedule_id || att.id || "");
            const attDate = att.session_date || att.date || (att.created_at ? att.created_at.slice(0, 10) : "");
            const sessionDate = s.session_date ? s.session_date.slice(0, 10) : "";
            const matchSession = attSid === sid || (Boolean(attDate) && Boolean(sessionDate) && attDate === sessionDate);
            return matchSession && checkItemPresent(att);
          }));

      if (isAttPresent && !days.includes(dayNum)) {
        days.push(dayNum);
      }
    });
    return days;
  }, [sessionsThisMonth, checkedInSessions, checkedOutSessions, coachAttendanceHistory, isEmployee, employeeCheckedInDates, employeeHistoryList, calYear, calMonth]);

  const scheduledDays = useMemo(() => {
    const days: number[] = [];
    sessionsThisMonth.forEach((s: any) => {
      const dateStr = s.session_date || s.date || s.start_time;
      const parts = parseDateParts(dateStr);
      if (parts && parts.year === calYear && parts.month === calMonth) {
        if (!days.includes(parts.day)) days.push(parts.day);
      }
    });
    return days;
  }, [sessionsThisMonth, calYear, calMonth]);

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
    const daySessions = sessionsThisMonth.filter((s: any) => {
      const parts = parseDateParts(s.session_date || s.date || s.start_time);
      return parts && parts.day === day;
    });
    if (daySessions.length > 0) {
      setSelectedSessionId(String(daySessions[0].id));
    } else {
      setSelectedSessionId(null);
    }
  };

  const handleResetToToday = () => {
    const now = new Date();
    setCalendarDate(now);
    setSelectedDay(now.getDate());
    setSelectedSessionId(null);
  };

  const handleStartAttendance = () => {
    if (!canDoAttendance) {
      toast.error("Tidak Dapat Melakukan Absensi", {
        description: restrictionReason || "Absensi hanya dapat dilakukan pada hari H jadwal aktif.",
      });
      return;
    }

    const params = new URLSearchParams();
    params.set("type", "check-in");
    if (selectedDateStr) params.set("date", selectedDateStr);
    if (activeSession?.id) params.set("sessionId", String(activeSession.id));
    router.push(`/pelatih/absen-masuk/kamera?${params.toString()}`);
  };

  const handleSelfieCheckOut = () => {
    if (!canDoAttendance && !isCheckedIn) {
      toast.error("Tidak Dapat Tutup Absensi", {
        description: restrictionReason || "Absensi hanya dapat dilakukan pada hari H jadwal aktif.",
      });
      return;
    }

    const params = new URLSearchParams();
    params.set("type", "check-out");
    if (selectedDateStr) params.set("date", selectedDateStr);
    if (activeSession?.id) params.set("sessionId", String(activeSession.id));
    router.push(`/pelatih/absen-masuk/kamera?${params.toString()}`);
  };

  const handleCheckOut = async () => {
    if (!isEmployee && !activeSession?.id) {
      toast.error("Sesi latihan tidak ditemukan");
      return;
    }

    const sid = activeSession?.id ? String(activeSession.id) : null;
    setIsCheckingOut(true);
    const toastId = toast.loading("Memproses tutup absensi...");

    try {
      const gps = await getCurrentGpsPosition();
      const payload: Record<string, any> = {
        ...gps,
        lat: gps.latitude,
        lng: gps.longitude,
        date: selectedDateStr,
        attendance_date: selectedDateStr,
        notes: isEmployee ? `Tutup Absensi Pegawai PWA (${selectedDateStr})` : `Tutup Absensi Pelatih PWA (${selectedDateStr})`,
      };
      if (sid) payload.session_id = sid;

      let res: any = null;

      if (isEmployee) {
        res = await employeeCheckOutMutation.mutateAsync(payload);
        setEmployeeCheckedOutDates((prev) => {
          const next = new Set(prev).add(selectedDateStr);
          saveStorageSet("ssb_employee_checked_out", next);
          return next;
        });
        refetchEmployeeToday();
        refetchEmployeeHistory();

        toast.success(res?.message || "Tutup Absensi Berhasil!", {
          id: toastId,
          description: "Presensi pegawai telah selesai ditutup.",
          duration: 4000,
        });
      } else if (sid) {
        try {
          res = await checkOutMutation.mutateAsync({ sessionId: sid, payload });
        } catch (checkOutErr) {
          console.warn("Check-out API warning:", checkOutErr);
        }

        try {
          await schedulesService.closeAttendance(sid);
        } catch (closeErr) {
          console.warn("Close attendance fallback warning:", closeErr);
        }

        setCheckedOutSessions((prev) => {
          const next = new Set(prev).add(sid);
          saveStorageSet("ssb_coach_checked_out_sessions", next);
          return next;
        });

        toast.success(res?.message || "Tutup Absensi Berhasil!", {
          id: toastId,
          description: "Presensi sesi latihan telah selesai ditutup.",
          duration: 4000,
        });
      }
    } catch (error: any) {
      const msg = formatAttendanceErrorMessage(error, "Gagal menutup absensi. Silakan coba lagi.");
      console.error("[Check-out Error]:", error);

      if (/selfie|foto|photo|image|kamera/i.test(String(error?.message || ""))) {
        toast.info("Tutup absensi membutuhkan foto selfie", {
          id: toastId,
          description: "Membuka kamera untuk verifikasi selfie tutup absensi...",
          duration: 3000,
        });
        handleSelfieCheckOut();
      } else {
        toast.error("Gagal Tutup Absensi", {
          id: toastId,
          description: msg,
          duration: 5000,
        });
      }
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-28 font-sans select-none">
      {/* 1. HEADER BANNER */}
      <AbsenHeader
        onBack={goBack}
        isEmployee={isEmployee}
        formattedTime={formattedTime}
        formattedDate={formattedDate}
      />

      <div className="p-5 max-w-md mx-auto w-full -mt-6 relative z-20 space-y-5">
        {/* 2. MAIN ACTION CARD (Connected dynamically to Selected Date / Real-Time Date) */}
        <AbsenActionCard
          isEmployee={isEmployee}
          isLoadingSessions={isLoadingSessions}
          isCheckedIn={isCheckedIn}
          isCheckedOut={isCheckedOut}
          isCheckingOut={isCheckingOut}
          activeSession={activeSession}
          todaySessions={sessionsOnSelectedDate}
          onSelectSessionId={setSelectedSessionId}
          employeeTodayData={employeeTodayData}
          formattedDate={formattedDate}
          selectedDateStr={selectedDateStr}
          formattedSelectedDate={formattedSelectedDate}
          isDateToday={isDateToday}
          isDatePast={isDatePast}
          isDateFuture={isDateFuture}
          canDoAttendance={canDoAttendance}
          restrictionReason={restrictionReason}
          onResetToToday={handleResetToToday}
          onStartAttendance={handleStartAttendance}
          onCheckOut={handleCheckOut}
          onSelfieCheckOut={handleSelfieCheckOut}
        />

        {/* 3. CALENDAR SUMMARY CARD */}
        <AbsenCalendarSummary
          monthTitle={monthTitle}
          onPrevMonth={() => {
            setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
            setSelectedDay(null);
          }}
          onNextMonth={() => {
            setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
            setSelectedDay(null);
          }}
          mondayOffset={mondayOffset}
          daysInMonth={daysInMonth}
          presentDays={presentDays}
          scheduledDays={scheduledDays}
          todayDate={todayDate}
          selectedDay={selectedDay}
          onSelectDay={handleSelectDay}
          isCurrentMonthNow={isCurrentMonthNow}
          sessionsThisMonth={sessionsThisMonth}
          activeSession={activeSession}
          onSelectSessionId={setSelectedSessionId}
          isEmployee={isEmployee}
        />
      </div>
    </div>
  );
}

export default function CoachAttendanceDashboard() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-sky-500" />
        </div>
      }
    >
      <CoachAttendanceDashboardContent />
    </Suspense>
  );
}
