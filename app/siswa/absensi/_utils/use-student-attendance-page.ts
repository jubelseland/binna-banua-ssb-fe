"use client";

import { useMemo, useState } from "react";
import {
  useStudentAttendance,
  useStudentAttendanceSummary,
} from "@/lib/api/students/use-students";
import { mapAttendanceMonth } from "./attendance-map";
import { MONTH_NAMES } from "./types";

export function useStudentAttendancePage() {
  const now = useMemo(() => new Date(), []);
  const [currentYear, setCurrentYear] = useState(() => now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => now.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState<number | null>(null);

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
  const currentMonthName = MONTH_NAMES[currentMonth - 1];
  const periodLabel = `${currentMonthName} ${currentYear}`;

  const handlePrevMonth = () => {
    setSelectedDate(null);
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear((year) => year - 1);
      return;
    }
    setCurrentMonth((month) => month - 1);
  };

  const handleNextMonth = () => {
    setSelectedDate(null);
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear((year) => year + 1);
      return;
    }
    setCurrentMonth((month) => month + 1);
  };

  return {
    currentYear,
    currentMonth,
    currentMonthName,
    periodLabel,
    isLoading: attendanceQuery.isLoading || summaryQuery.isLoading,
    summaryStats,
    attendanceRecords,
    selectedDateValue,
    selectedRecord: attendanceRecords[selectedDateValue],
    emptyOffset,
    totalDays,
    todayDate,
    handlePrevMonth,
    handleNextMonth,
    selectDate: setSelectedDate,
  };
}
