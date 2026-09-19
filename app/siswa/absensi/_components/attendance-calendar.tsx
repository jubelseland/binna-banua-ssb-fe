"use client";

import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  User,
  XCircle,
} from "lucide-react";
import {
  ATTENDANCE_STATUS_STYLES,
  DAYS_OF_WEEK,
  type AttendanceRecord,
  type AttendanceStatus,
} from "../_utils";

const STATUS_ICONS: Record<AttendanceStatus, ReactNode> = {
  hadir: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  izin: <Clock className="h-4 w-4 text-sky-600" />,
  sakit: <AlertCircle className="h-4 w-4 text-orange-600" />,
  alpa: <XCircle className="h-4 w-4 text-rose-600" />,
};

interface AttendanceCalendarProps {
  periodLabel: string;
  monthName: string;
  year: number;
  emptyOffset: number;
  totalDays: number;
  todayDate: number | null;
  selectedDateValue: number;
  selectedRecord?: AttendanceRecord;
  attendanceRecords: Record<number, AttendanceRecord>;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (date: number) => void;
}

export function AttendanceCalendar({
  periodLabel,
  monthName,
  year,
  emptyOffset,
  totalDays,
  todayDate,
  selectedDateValue,
  selectedRecord,
  attendanceRecords,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
}: AttendanceCalendarProps) {
  const handleSelectDate = (dateNum: number) => {
    onSelectDate(dateNum);
    const record = attendanceRecords[dateNum];
    const badge = record ? ATTENDANCE_STATUS_STYLES[record.status] : null;

    if (record && badge) {
      toast.info(`Tanggal ${dateNum} ${monthName}: ${badge.label}`, {
        description: `Sesi: ${record.sessionTitle}`,
        duration: 1500,
      });
      return;
    }

    toast.info(`Tanggal ${dateNum} ${monthName} ${year}`, {
      description: "Tidak ada jadwal latihan di hari ini.",
      duration: 1500,
    });
  };

  const selectedBadge = selectedRecord
    ? ATTENDANCE_STATUS_STYLES[selectedRecord.status]
    : null;

  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-[0_6px_25px_rgba(0,0,0,0.04)] sm:p-6">
      <div className="mb-4 flex flex-col justify-between gap-y-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center space-x-2">
          <span className="text-base font-black tracking-tight text-slate-900">
            {periodLabel}
          </span>
          <div className="flex items-center space-x-0.5">
            <button
              onClick={onPrevMonth}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-all hover:bg-slate-100 active:scale-95"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={onNextMonth}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-all hover:bg-slate-100 active:scale-95"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-[10px] font-bold text-slate-500">
          <span className="flex items-center">
            <span className="mr-1 h-2 w-2 rounded-full bg-emerald-500" />
            Hadir
          </span>
          <span className="flex items-center">
            <span className="mr-1 h-2 w-2 rounded-full bg-sky-500" />
            Izin
          </span>
          <span className="flex items-center">
            <span className="mr-1 h-2 w-2 rounded-full bg-orange-500" />
            Sakit
          </span>
          <span className="flex items-center">
            <span className="mr-1 h-2 w-2 rounded-full bg-rose-500" />
            Alpa
          </span>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-7 gap-1 text-center">
        {DAYS_OF_WEEK.map((day, index) => (
          <div
            key={`${day}-${index}`}
            className={`py-1 text-xs font-extrabold ${
              index >= 5 ? "text-rose-500" : "text-slate-400"
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center sm:gap-2">
        {Array.from({ length: emptyOffset }).map((_, idx) => (
          <div key={`empty-${idx}`} className="pointer-events-none h-10 sm:h-11" />
        ))}

        {Array.from({ length: totalDays }).map((_, idx) => {
          const dateNum = idx + 1;
          const record = attendanceRecords[dateNum];
          const badge = record ? ATTENDANCE_STATUS_STYLES[record.status] : null;
          const isSelected = selectedDateValue === dateNum;
          const isToday = dateNum === todayDate;

          return (
            <button
              key={dateNum}
              onClick={() => handleSelectDate(dateNum)}
              className={`relative flex h-10 cursor-pointer items-center justify-center rounded-2xl text-xs font-extrabold transition-all outline-none sm:h-11 sm:text-sm ${
                record && badge
                  ? `${badge.bg} scale-100 font-black shadow-md hover:scale-105`
                  : "text-slate-600 hover:bg-slate-50"
              } ${
                isSelected
                  ? "z-10 scale-105 font-black ring-2 ring-slate-900 ring-offset-2"
                  : ""
              } ${
                isToday
                  ? "border-2 border-dashed border-sky-500 bg-sky-50/50 font-black text-sky-600!"
                  : ""
              }`}
            >
              <span>{dateNum}</span>
            </button>
          );
        })}
      </div>

      {selectedRecord && selectedBadge && (
        <div className="mt-4 border-t border-slate-100 pt-3.5">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800">
                Tgl {selectedRecord.date} {monthName} · {selectedRecord.sessionTitle}
              </span>
              <span
                className={`flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${selectedBadge.cardBg}`}
              >
                {STATUS_ICONS[selectedRecord.status]}
                {selectedBadge.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-slate-400" />
                {selectedRecord.coachName}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {selectedRecord.time}
              </span>
              {selectedRecord.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {selectedRecord.location}
                </span>
              )}
            </div>
            {selectedRecord.note && (
              <p className="mt-2 border-t border-slate-200/60 pt-2 text-[11px] text-slate-600 italic">
                Catatan: {selectedRecord.note}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-[11px] text-slate-400">
        <span>💡 Rekapitulasi absensi latihan bulan berjalan.</span>
        {todayDate ? (
          <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 font-bold text-sky-500">
            Hari ini: Tgl {todayDate}
          </span>
        ) : (
          <span className="font-medium text-slate-400">Bulan lain</span>
        )}
      </div>
    </div>
  );
}
