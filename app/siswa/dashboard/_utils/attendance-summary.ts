type UnknownRecord = Record<string, unknown>;

export interface StudentAttendanceSummaryView {
  percentageLabel: string;
  comparisonLabel: string | null;
}

function asRecord(value: unknown): UnknownRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as UnknownRecord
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

function findSummaryRecord(response: unknown): UnknownRecord | null {
  const root = asRecord(response);
  if (!root) return null;

  const data = asRecord(root.data);
  const nestedSummary = data && (asRecord(data.summary) || asRecord(data.statistics));

  return nestedSummary || data || asRecord(root.summary) || asRecord(root.statistics) || root;
}

function formatPercentage(value: number | null) {
  if (value === null) return "—";
  return `${Math.round(Math.max(0, Math.min(100, value)))}%`;
}

function getComparisonLabel(record: UnknownRecord, percentage: number | null) {
  if (percentage === null) return null;

  const comparison = asRecord(record.comparison) || asRecord(record.change) || asRecord(record.previous_period);
  const previousPercentage =
    firstNumber(record, [
      "previous_percentage",
      "previous_percentage_value",
      "last_period_percentage",
      "comparison_percentage",
    ]) ?? (comparison ? firstNumber(comparison, ["percentage", "value", "previous_percentage"]) : null);

  if (previousPercentage === null) return null;

  const direction = percentage >= previousPercentage ? "↑" : "↓";
  const periodLabel =
    (comparison && (typeof comparison.label === "string" ? comparison.label : null)) ||
    (typeof record.previous_period_label === "string" ? record.previous_period_label : null);

  return `${direction} ${Math.round(previousPercentage)}%${periodLabel ? ` di ${periodLabel}` : ""}`;
}

export function getStudentAttendanceSummaryView(response: unknown): StudentAttendanceSummaryView {
  const record = findSummaryRecord(response);

  if (!record) {
    return { percentageLabel: "—", comparisonLabel: null };
  }

  const percentage = firstNumber(record, [
    "percentage",
    "percentage_value",
    "attendance_percentage",
    "attendance_rate",
    "rate",
  ]);
  const eligible = firstNumber(record, ["eligible", "total_eligible", "total"]);
  const attended = firstNumber(record, ["attended", "present", "hadir", "total_present"]);
  const calculatedPercentage =
    percentage ?? (eligible && eligible > 0 && attended !== null ? (attended / eligible) * 100 : null);

  return {
    percentageLabel: formatPercentage(calculatedPercentage),
    comparisonLabel: getComparisonLabel(record, calculatedPercentage),
  };
}
