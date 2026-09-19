"use client";

import {
  ATTENDANCE_STATUS_STYLES,
  type AttendanceMonthSlide,
} from "../_utils";

interface AttendanceMonthSlideProps {
  slide: AttendanceMonthSlide;
  weekdays: string[];
  selectedDateValue: number;
  isActive: boolean;
  onSelectDate: (date: number) => void;
}

export function AttendanceMonthSlideView({
  slide,
  weekdays,
  selectedDateValue,
  isActive,
  onSelectDate,
}: AttendanceMonthSlideProps) {
  return (
    <div className="flex min-w-0 flex-col">
      <div className="mb-3 grid grid-cols-7 gap-1 text-center">
        {weekdays.map((day, index) => (
          <div
            key={`${slide.periodKey}-${day}-${index}`}
            className={`py-1 text-xs font-extrabold ${
              index >= 5 ? "text-rose-500" : "text-slate-400"
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center sm:gap-2">
        {Array.from({ length: slide.emptyOffset }).map((_, idx) => (
          <div key={`${slide.periodKey}-empty-${idx}`} className="h-10 sm:h-11" />
        ))}

        {Array.from({ length: slide.totalDays }).map((_, idx) => {
          const dateNum = idx + 1;
          const record = slide.attendanceRecords[dateNum];
          const badge = record ? ATTENDANCE_STATUS_STYLES[record.status] : null;
          const isSelected = isActive && selectedDateValue === dateNum;
          const isToday = dateNum === slide.todayDate;

          return (
            <button
              key={`${slide.periodKey}-${dateNum}`}
              type="button"
              onClick={() => {
                if (isActive) onSelectDate(dateNum);
              }}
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
    </div>
  );
}
