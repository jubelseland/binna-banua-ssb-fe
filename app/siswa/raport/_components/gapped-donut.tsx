"use client";

import { ATTENDANCE_EMPTY_COLOR, type AttendanceSlice } from "../_utils/attendance-chart";

const SIZE = 220;
const CENTER = SIZE / 2;
const RADIUS = 76;
const STROKE = 22;
const GAP_DEG = 22;

function polar(degree: number) {
  const radian = ((degree - 90) * Math.PI) / 180;
  return {
    x: CENTER + RADIUS * Math.cos(radian),
    y: CENTER + RADIUS * Math.sin(radian),
  };
}

function arcPath(startDeg: number, endDeg: number) {
  const start = polar(startDeg);
  const end = polar(endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function buildArcs(slices: AttendanceSlice[], totalSessions: number) {
  const active = slices.filter((slice) => slice.value > 0);
  const recorded = active.reduce((sum, slice) => sum + slice.value, 0);
  const total = Math.max(totalSessions, recorded);
  if (total === 0 || active.length === 0) return [];

  const unit = 360 / total;
  let cursor = 0;

  return active.map((slice) => {
    const span = slice.value * unit;
    const sweep = Math.max(span - GAP_DEG, 10);
    const start = cursor + (span - sweep) / 2;
    const end = start + sweep;
    cursor += span;
    return { ...slice, start, end };
  });
}

export function GappedDonut({
  slices,
  totalSessions,
  label,
  caption,
  description,
}: {
  slices: AttendanceSlice[];
  totalSessions: number;
  label: string;
  caption: string;
  description: string;
}) {
  const arcs = buildArcs(slices, totalSessions);

  return (
    <div className="relative mx-auto size-[220px]" role="img" aria-label={description}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full" aria-hidden="true">
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke={ATTENDANCE_EMPTY_COLOR}
          strokeWidth={STROKE}
        />
        {arcs.map((arc) => (
          <path
            key={arc.id}
            d={arcPath(arc.start, arc.end)}
            fill="none"
            stroke={arc.color}
            strokeWidth={STROKE}
            strokeLinecap="round"
          />
        ))}
      </svg>
      <div className="absolute inset-[42px] flex flex-col items-center justify-center rounded-full bg-white text-center">
        <p className="text-[34px] font-black leading-none tracking-tight text-slate-900 tabular-nums">
          {label}
        </p>
        <p className="mt-1.5 text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
          {caption}
        </p>
      </div>
    </div>
  );
}
