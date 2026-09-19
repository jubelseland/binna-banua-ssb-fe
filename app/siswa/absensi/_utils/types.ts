export type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpa";

export interface AttendanceRecord {
  date: number;
  status: AttendanceStatus;
  sessionTitle: string;
  coachName: string;
  time: string;
  location?: string;
  note?: string;
}

export interface AttendanceSummary {
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
}

export interface AttendanceDateParts {
  year: number;
  month: number;
  day: number;
}

export const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const DAYS_OF_WEEK = ["S", "S", "R", "K", "J", "S", "M"] as const;

export const EMPTY_ATTENDANCE_SUMMARY: AttendanceSummary = {
  hadir: 0,
  izin: 0,
  sakit: 0,
  alpa: 0,
};

export const ATTENDANCE_STATUS_STYLES: Record<
  AttendanceStatus,
  {
    label: string;
    bg: string;
    cardBg: string;
    dot: string;
  }
> = {
  hadir: {
    label: "Hadir",
    bg: "bg-emerald-500 text-white shadow-emerald-500/30",
    cardBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  izin: {
    label: "Izin",
    bg: "bg-sky-500 text-white shadow-sky-500/30",
    cardBg: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
  },
  sakit: {
    label: "Sakit",
    bg: "bg-orange-500 text-white shadow-orange-500/30",
    cardBg: "bg-orange-50 text-orange-700 border-orange-200",
    dot: "bg-orange-500",
  },
  alpa: {
    label: "Alpa",
    bg: "bg-rose-500 text-white shadow-rose-500/30",
    cardBg: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
  },
};
