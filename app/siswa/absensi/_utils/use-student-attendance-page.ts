"use client";

import { useMemo, useState } from "react";
import {
  useStudentAttendance,
  useStudentAttendanceSummary,
} from "@/lib/api/students/use-students";
import { useTranslation } from "@/store/i18n-store";
import { mapAttendanceMonth } from "./attendance-map";
import {
  buildPeriodKeys,
  formatMonthName,
  formatPeriodLabel,
  parsePeriodKey,
  toPeriodKey,
} from "./periods";

export function useStudentAttendancePage() {
  const { lang } = useTranslation();
  const now = useMemo(() => new Date(), []);
  const [currentYear, setCurrentYear] = useState(() => now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => now.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState<number | null>(null);

  const periodKeys = useMemo(() => buildPeriodKeys(now), [now]);
  const periodKey = toPeriodKey(currentYear, currentMonth);

  const attendanceQuery = useStudentAttendance({
    month: currentMonth,
    year: currentYear,
  });
  const summaryQuery = useStudentAttendanceSummary({
    month: currentMonth,
    year: currentYear,
  });

  const { attendanceRecords, summaryStats } = useMemo(
    () =>
      mapAttendanceMonth(
        attendanceQuery.data,
        summaryQuery.data,
        currentYear,
        currentMonth,
      ),
    [attendanceQuery.data, summaryQuery.data, currentYear, currentMonth],
  );

  const attendanceDates = Object.keys(attendanceRecords).map(Number);
  const selectedDateValue =
    selectedDate ??
    (attendanceDates.length > 0 ? Math.max(...attendanceDates) : now.getDate());

  const firstDayIndex = new Date(currentYear, currentMonth - 1, 1).getDay();
  const emptyOffset = (firstDayIndex + 6) % 7;
  const totalDays = new Date(currentYear, currentMonth, 0).getDate();
  const isCurrentMonthNow =
    now.getFullYear() === currentYear && now.getMonth() + 1 === currentMonth;
  const todayDate = isCurrentMonthNow ? now.getDate() : null;
  const currentMonthName = formatMonthName(currentMonth, lang);
  const periodLabel = formatPeriodLabel(currentYear, currentMonth, lang);
  const periodIndex = periodKeys.indexOf(periodKey);

  const setPeriod = (key: string) => {
    const parsed = parsePeriodKey(key);
    if (!parsed || key === periodKey) return;
    setSelectedDate(null);
    setCurrentYear(parsed.year);
    setCurrentMonth(parsed.month);
  };

  const handlePrevMonth = () => {
    if (periodIndex <= 0) return;
    const previous = periodKeys[periodIndex - 1];
    if (previous) setPeriod(previous);
  };

  const handleNextMonth = () => {
    if (periodIndex < 0 || periodIndex >= periodKeys.length - 1) return;
    const next = periodKeys[periodIndex + 1];
    if (next) setPeriod(next);
  };

  return {
    currentYear,
    currentMonthName,
    periodLabel,
    periodKey,
    periodKeys,
    canGoPrev: periodIndex > 0,
    canGoNext: periodIndex >= 0 && periodIndex < periodKeys.length - 1,
    isLoading: attendanceQuery.isLoading || summaryQuery.isLoading,
    summaryStats,
    attendanceRecords,
    selectedDateValue,
    selectedRecord: attendanceRecords[selectedDateValue],
    emptyOffset,
    totalDays,
    todayDate,
    setPeriod,
    handlePrevMonth,
    handleNextMonth,
    selectDate: setSelectedDate,
  };
}
