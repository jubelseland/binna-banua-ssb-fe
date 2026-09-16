import {
  ATTENDANCE_SLICE_COLORS,
  type AttendancePeriodFilter,
  type CoachAttendanceSlice,
  type CoachAttendanceSliceId,
  type CoachAttendanceSummaryData,
} from "./attendance-summary.types";

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function parseDate(dStr: any): { year: number; month: number; day: number; iso: string } | null {
  if (!dStr) return null;
  const str = String(dStr).trim();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const y = parseInt(match[1], 10);
    const m = parseInt(match[2], 10) - 1;
    const d = parseInt(match[3], 10);
    return {
      year: y,
      month: m,
      day: d,
      iso: `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    };
  }
  const dateObj = new Date(str);
  if (isNaN(dateObj.getTime())) return null;
  const y = dateObj.getFullYear();
  const m = dateObj.getMonth();
  const d = dateObj.getDate();
  return {
    year: y,
    month: m,
    day: d,
    iso: `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
  };
}

const SLICE_TITLES: Record<CoachAttendanceSliceId, string> = {
  present: "Hadir",
  late: "Telat",
  permission: "Izin",
  sick: "Sakit",
  alpha: "Alpha",
  unrecorded: "Belum",
};

interface CalculateAttendanceSummaryParams {
  calendarDate: Date;
  filterType?: AttendancePeriodFilter;
  sessions: any[];
  attendanceHistory: any[];
  employeeTodayData: any;
  checkedInSessions: Set<string>;
  employeeCheckedInDates: Set<string>;
  isEmployee: boolean;
  currentCoachId?: string | null;
  currentUserId?: string | null;
}

export function calculateAttendanceSummary({
  calendarDate,
  filterType = "this_month",
  sessions,
  attendanceHistory,
  employeeTodayData,
  checkedInSessions,
  employeeCheckedInDates,
  isEmployee,
  currentCoachId,
  currentUserId,
}: CalculateAttendanceSummaryParams): CoachAttendanceSummaryData {
  const now = new Date();
  let startRangeDate: Date;
  let endRangeDate: Date;
  let filterLabel = "Bulan Ini";

  if (filterType === "this_month") {
    const calYear = calendarDate.getFullYear();
    const calMonth = calendarDate.getMonth();
    startRangeDate = new Date(calYear, calMonth, 1);
    const isThisCurrentMonth = now.getFullYear() === calYear && now.getMonth() === calMonth;
    const lastDay = new Date(calYear, calMonth + 1, 0).getDate();
    endRangeDate = new Date(calYear, calMonth, isThisCurrentMonth ? now.getDate() : lastDay);
    filterLabel = isThisCurrentMonth ? "Bulan Ini" : `Bulan ${MONTH_NAMES[calMonth]}`;
  } else {
    // current_period (Semester / Periode Akademik: Jan-Jun atau Jul-Des)
    const currentMonth = now.getMonth();
    const isFirstSemester = currentMonth < 6;
    const semStartMonth = isFirstSemester ? 0 : 6;
    startRangeDate = new Date(now.getFullYear(), semStartMonth, 1);
    const semEndMonth = isFirstSemester ? 5 : 11;
    const lastSemDay = new Date(now.getFullYear(), semEndMonth + 1, 0).getDate();
    endRangeDate = new Date(now.getFullYear(), semEndMonth, lastSemDay);
    filterLabel = "Periode";
  }

  const startIso = `${startRangeDate.getFullYear()}-${String(startRangeDate.getMonth() + 1).padStart(2, "0")}-${String(startRangeDate.getDate()).padStart(2, "0")}`;
  const endIso = `${endRangeDate.getFullYear()}-${String(endRangeDate.getMonth() + 1).padStart(2, "0")}-${String(endRangeDate.getDate()).padStart(2, "0")}`;

  const sameMonthAndYear =
    startRangeDate.getMonth() === endRangeDate.getMonth() &&
    startRangeDate.getFullYear() === endRangeDate.getFullYear();

  const periodRangeLabel = sameMonthAndYear
    ? `${startRangeDate.getDate()} – ${endRangeDate.getDate()} ${MONTH_NAMES[startRangeDate.getMonth()]} ${startRangeDate.getFullYear()}`
    : `${startRangeDate.getDate()} ${MONTH_NAMES[startRangeDate.getMonth()]} – ${endRangeDate.getDate()} ${MONTH_NAMES[endRangeDate.getMonth()]} ${endRangeDate.getFullYear()}`;

  let presentCount = 0;
  let lateCount = 0;
  let permissionCount = 0;
  let sickCount = 0;
  let alphaCount = 0;
  let unrecordedCount = 0;

  const recordedDates = new Set<string>();

  // 1. Process attendance history items from API
  if (Array.isArray(attendanceHistory)) {
    attendanceHistory.forEach((att: any) => {
      const dateStr =
        att.attendance_date ||
        att.date ||
        att.session_date ||
        att.check_in_at ||
        att.created_at;
      const parsed = parseDate(dateStr);
      if (!parsed || parsed.iso < startIso || parsed.iso > endIso) return;

      recordedDates.add(parsed.iso);

      const status = String(
        att.status ||
        att.attendance_status ||
        att.presence_status ||
        ""
      ).toLowerCase().trim();

      const isLate = Boolean(
        att.is_late ||
        att.late ||
        att.late_minutes > 0 ||
        status === "late" ||
        status === "terlambat" ||
        status === "telat"
      );

      if (isLate) {
        lateCount++;
      } else if (
        status === "present" ||
        status === "hadir" ||
        status === "completed" ||
        status === "checked_in" ||
        Boolean(att.check_in_at)
      ) {
        presentCount++;
      } else if (
        status === "permission" ||
        status === "izin" ||
        status === "excused" ||
        status === "cuti"
      ) {
        permissionCount++;
      } else if (status === "sick" || status === "sakit") {
        sickCount++;
      } else if (status === "alpha" || status === "absent" || status === "tanpa_keterangan") {
        alphaCount++;
      } else {
        unrecordedCount++;
      }
    });
  }

  // 2. Process sessions in range (for coach)
  let sessionsInRangeCount = 0;
  if (!isEmployee && Array.isArray(sessions)) {
    sessions.forEach((s: any) => {
      const dateStr = s.session_date || s.date || s.start_time;
      const parsed = parseDate(dateStr);
      if (!parsed || parsed.iso < startIso || parsed.iso > endIso) return;

      sessionsInRangeCount++;
      const dateKey = parsed.iso;
      const sid = String(s.id);

      // Check if session was already counted via history
      if (recordedDates.has(dateKey)) return;

      const isLocallyCheckedIn = checkedInSessions.has(sid) || checkedInSessions.has(dateKey);
      const isCoachAttended = Boolean(
        s.coach_checked_in_at ||
        s.checked_in_at ||
        s.has_coach_attendance ||
        (s.coach_id && (String(s.coach_id) === String(currentCoachId) || String(s.coach_id) === String(currentUserId)) && s.coach_attendance_status === "present")
      );

      if (isLocallyCheckedIn || isCoachAttended) {
        recordedDates.add(dateKey);
        const isLate = Boolean(s.is_late || s.late_minutes > 0);
        if (isLate) {
          lateCount++;
        } else {
          presentCount++;
        }
      } else if (dateKey < `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`) {
        // Past scheduled session with no attendance
        unrecordedCount++;
      }
    });
  }

  // 3. Fallback check for local storage check-ins not present in API history
  if (isEmployee) {
    employeeCheckedInDates.forEach((dateKey) => {
      const parsed = parseDate(dateKey);
      if (parsed && parsed.iso >= startIso && parsed.iso <= endIso && !recordedDates.has(dateKey)) {
        recordedDates.add(dateKey);
        presentCount++;
      }
    });
  }

  const recordedTotal = presentCount + lateCount + permissionCount + sickCount + alphaCount + unrecordedCount;

  // Calculate realistic active days up to today (for employee)
  const effectiveEndDate = endRangeDate > now ? now : endRangeDate;
  const diffTime = Math.max(0, effectiveEndDate.getTime() - startRangeDate.getTime());
  const elapsedDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

  const totalSessions = Math.max(
    recordedTotal,
    !isEmployee ? sessionsInRangeCount : elapsedDays
  );

  if (totalSessions > recordedTotal) {
    unrecordedCount += (totalSessions - recordedTotal);
  }

  const effectiveTotal = Math.max(1, totalSessions);
  const totalAttended = presentCount + lateCount;
  const percentage = totalSessions > 0 ? Math.round((totalAttended / totalSessions) * 100) : 0;
  const percentageLabel = `${percentage}%`;

  const slices: CoachAttendanceSlice[] = [
    {
      id: "present",
      label: SLICE_TITLES.present,
      value: presentCount,
      percentage: Math.round((presentCount / effectiveTotal) * 100),
      color: ATTENDANCE_SLICE_COLORS.present,
    },
    {
      id: "late",
      label: SLICE_TITLES.late,
      value: lateCount,
      percentage: Math.round((lateCount / effectiveTotal) * 100),
      color: ATTENDANCE_SLICE_COLORS.late,
    },
    {
      id: "permission",
      label: SLICE_TITLES.permission,
      value: permissionCount,
      percentage: Math.round((permissionCount / effectiveTotal) * 100),
      color: ATTENDANCE_SLICE_COLORS.permission,
    },
    {
      id: "sick",
      label: SLICE_TITLES.sick,
      value: sickCount,
      percentage: Math.round((sickCount / effectiveTotal) * 100),
      color: ATTENDANCE_SLICE_COLORS.sick,
    },
    {
      id: "alpha",
      label: SLICE_TITLES.alpha,
      value: alphaCount,
      percentage: Math.round((alphaCount / effectiveTotal) * 100),
      color: ATTENDANCE_SLICE_COLORS.alpha,
    },
    {
      id: "unrecorded",
      label: SLICE_TITLES.unrecorded,
      value: unrecordedCount,
      percentage: Math.round((unrecordedCount / effectiveTotal) * 100),
      color: ATTENDANCE_SLICE_COLORS.unrecorded,
    },
  ];

  return {
    percentage,
    percentageLabel,
    totalSessions,
    periodRangeLabel,
    filterType,
    filterLabel,
    slices,
  };
}
