type UnknownRecord = Record<string, unknown>;

export const ATTENDANCE_SLICE_COLORS = {
  present: "#22c55e",
  late: "#f97316",
  permission: "#3b82f6",
  sick: "#fb7185",
  alpha: "#ef4444",
  unrecorded: "#475569",
} as const;

export const ATTENDANCE_EMPTY_COLOR = "#f1f5f9";

export type AttendanceSliceId = keyof typeof ATTENDANCE_SLICE_COLORS;

export type AttendanceSlice = {
  id: AttendanceSliceId;
  value: number;
  color: string;
};

export type ReportAttendanceChart = {
  percentage: number;
  percentageLabel: string;
  totalSessions: number;
  periodFrom: string | null;
  periodUntil: string | null;
  slices: AttendanceSlice[];
};

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;

  const parsed = Number(value.replace("%", "").replace(",", ".").trim());
  return Number.isFinite(parsed) ? parsed : null;
}

function firstNumber(record: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = asNumber(record[key]);
    if (value !== null) return value;
  }
  return null;
}

function firstText(record: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function findSummaryRecord(response: unknown): UnknownRecord | null {
  const root = asRecord(response);
  if (!root) return null;

  const data = asRecord(root.data);
  return data || asRecord(root.summary) || root;
}

function formatPercentage(value: number) {
  const clamped = Math.max(0, Math.min(100, value));
  if (Number.isInteger(clamped)) return `${clamped}%`;
  return `${clamped.toFixed(1)}%`;
}

function countValue(record: UnknownRecord, keys: string[]) {
  return Math.max(0, Math.round(firstNumber(record, keys) ?? 0));
}

export function getReportAttendanceChart(response: unknown): ReportAttendanceChart | null {
  const record = findSummaryRecord(response);
  if (!record) return null;

  const period = asRecord(record.period);
  const percentage =
    firstNumber(record, ["attendance_percentage", "percentage", "effective_percentage"]) ?? 0;

  const present = countValue(record, ["present_sessions", "present"]);
  const late = countValue(record, ["late_sessions", "late"]);
  const permission = countValue(record, ["permission_sessions", "excused_sessions", "excused"]);
  const sick = countValue(record, ["sick_sessions"]);
  const alpha = countValue(record, ["alpha_sessions", "absent"]);
  const recorded = present + late + permission + sick + alpha;
  const unrecordedFromApi = countValue(record, ["unrecorded_sessions"]);
  const totalSessions = Math.max(
    countValue(record, ["total_sessions", "total", "eligible"]),
    recorded + unrecordedFromApi,
  );
  const unrecorded = Math.max(unrecordedFromApi, totalSessions - recorded);

  const slices: AttendanceSlice[] = [
    { id: "present", value: present, color: ATTENDANCE_SLICE_COLORS.present },
    { id: "late", value: late, color: ATTENDANCE_SLICE_COLORS.late },
    { id: "permission", value: permission, color: ATTENDANCE_SLICE_COLORS.permission },
    { id: "sick", value: sick, color: ATTENDANCE_SLICE_COLORS.sick },
    { id: "alpha", value: alpha, color: ATTENDANCE_SLICE_COLORS.alpha },
    { id: "unrecorded", value: unrecorded, color: ATTENDANCE_SLICE_COLORS.unrecorded },
  ];

  return {
    percentage,
    percentageLabel: formatPercentage(percentage),
    totalSessions,
    periodFrom: period ? firstText(period, ["from", "start_date"]) : null,
    periodUntil: period ? firstText(period, ["until", "end_date"]) : null,
    slices,
  };
}

export function mergeReportAttendanceCharts(
  responses: unknown[],
  periodFrom: string,
  periodUntil: string,
): ReportAttendanceChart | null {
  const charts = responses
    .map((response) => getReportAttendanceChart(response))
    .filter((item): item is ReportAttendanceChart => Boolean(item));

  if (charts.length === 0) {
    return {
      percentage: 0,
      percentageLabel: "0%",
      totalSessions: 0,
      periodFrom,
      periodUntil,
      slices: (Object.keys(ATTENDANCE_SLICE_COLORS) as AttendanceSliceId[]).map((id) => ({
        id,
        value: 0,
        color: ATTENDANCE_SLICE_COLORS[id],
      })),
    };
  }

  const values: Record<AttendanceSliceId, number> = {
    present: 0,
    late: 0,
    permission: 0,
    sick: 0,
    alpha: 0,
    unrecorded: 0,
  };
  let totalSessions = 0;
  let weightedPercentage = 0;

  for (const chart of charts) {
    for (const slice of chart.slices) {
      values[slice.id] += slice.value;
    }
    totalSessions += chart.totalSessions;
    weightedPercentage += chart.percentage * chart.totalSessions;
  }

  const percentage = totalSessions > 0 ? weightedPercentage / totalSessions : 0;

  return {
    percentage,
    percentageLabel: formatPercentage(percentage),
    totalSessions,
    periodFrom,
    periodUntil,
    slices: (Object.keys(values) as AttendanceSliceId[]).map((id) => ({
      id,
      value: values[id],
      color: ATTENDANCE_SLICE_COLORS[id],
    })),
  };
}
