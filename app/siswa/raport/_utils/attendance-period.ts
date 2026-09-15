export const ATTENDANCE_SUMMARY_TYPES = [
  "this_month",
  "last_2_months",
  "last_3_months",
  "current_period",
] as const;

export type AttendanceSummaryType = (typeof ATTENDANCE_SUMMARY_TYPES)[number];

export const DEFAULT_ATTENDANCE_SUMMARY_TYPE: AttendanceSummaryType = "this_month";

export const ATTENDANCE_SUMMARY_TYPE_META: Record<
  AttendanceSummaryType,
  {
    labelKey:
      | "student_raport_range_month"
      | "student_raport_range_2_months"
      | "student_raport_range_3_months"
      | "student_raport_range_period";
    descKey:
      | "student_raport_range_month_desc"
      | "student_raport_range_2_months_desc"
      | "student_raport_range_3_months_desc"
      | "student_raport_range_period_desc";
    icon: "month" | "months" | "period";
  }
> = {
  this_month: {
    labelKey: "student_raport_range_month",
    descKey: "student_raport_range_month_desc",
    icon: "month",
  },
  last_2_months: {
    labelKey: "student_raport_range_2_months",
    descKey: "student_raport_range_2_months_desc",
    icon: "months",
  },
  last_3_months: {
    labelKey: "student_raport_range_3_months",
    descKey: "student_raport_range_3_months_desc",
    icon: "months",
  },
  current_period: {
    labelKey: "student_raport_range_period",
    descKey: "student_raport_range_period_desc",
    icon: "period",
  },
};
