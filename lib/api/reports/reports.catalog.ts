import type { StudentReport } from "./reports.schemas";

export function getReportTitle(report: StudentReport, language: "id" | "en") {
  const periodName = report.training_period?.name?.trim();
  const fileName = report.original_name?.trim().replace(/\.[^.]+$/, "");
  const subject = periodName || fileName;

  if (!subject) return language === "id" ? "Raport evaluasi" : "Evaluation report";
  if (/^(raport|report)\b/i.test(subject)) return subject;

  return `${language === "id" ? "Raport" : "Report"} ${subject}`;
}

export function getReportPeriodLabel(report: StudentReport, language: "id" | "en") {
  const rawDate =
    report.training_period?.end_date ||
    report.training_period?.start_date ||
    report.created_at;

  if (!rawDate) return language === "id" ? "Periode belum tersedia" : "Period unavailable";

  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) {
    return language === "id" ? "Periode belum tersedia" : "Period unavailable";
  }

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatFullDate(value: string | null | undefined, language: "id" | "en") {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat(language === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function getReportDateRangeLabel(report: StudentReport, language: "id" | "en") {
  const startDate = formatFullDate(report.training_period?.start_date, language);
  const endDate = formatFullDate(report.training_period?.end_date, language);

  if (startDate && endDate) return `${startDate} – ${endDate}`;
  return startDate || endDate || (language === "id" ? "Belum tersedia" : "Unavailable");
}
