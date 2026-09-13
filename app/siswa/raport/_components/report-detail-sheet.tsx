"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Download,
  FileText,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  getReportDateRangeLabel,
  getReportTitle,
} from "@/lib/api/reports/reports.catalog";
import type { StudentReport } from "@/lib/api/reports/reports.schemas";
import type { StudentReportDownload } from "@/lib/api/reports/reports.service";
import {
  useDownloadStudentReport,
  useStudentReport,
} from "@/lib/api/reports/use-reports";
import { useTranslation } from "@/store/i18n-store";

interface ReportDetailSheetProps {
  open: boolean;
  reportId: string | null;
  summaryReport?: StudentReport;
  onClose: () => void;
}

type PreviewKind = "image" | "pdf" | "unsupported";
type PreviewStatus = "loading" | "ready" | "error";

function mergeReportDetail(
  summary: StudentReport | undefined,
  detail: StudentReport | null | undefined,
) {
  if (!summary) return detail ?? null;
  if (!detail) return summary;

  return {
    ...summary,
    ...detail,
    training_period: detail.training_period ?? summary.training_period,
  } satisfies StudentReport;
}

function getPreviewKind(report: StudentReport): PreviewKind {
  const mimeType = (report.mime_type || "").toLowerCase();
  let fileName = (report.original_name || "").toLowerCase();

  if (!fileName && report.file_path) {
    try {
      fileName = new URL(report.file_path).pathname.toLowerCase();
    } catch {
      fileName = report.file_path.toLowerCase().split("?")[0] || "";
    }
  }

  if (mimeType.startsWith("image/") || /\.(jpe?g|png|webp|gif|svg)$/i.test(fileName)) {
    return "image";
  }
  if (mimeType.includes("pdf") || fileName.endsWith(".pdf")) return "pdf";
  return "unsupported";
}

function getPreviewUrl(report: StudentReport | null | undefined) {
  const rawUrl = report?.file_path?.trim();
  if (!rawUrl) return null;

  try {
    const url = new URL(rawUrl);
    return url.protocol === "https:" || url.protocol === "http:" ? rawUrl : null;
  } catch {
    return null;
  }
}

function saveReportFile(file: StudentReportDownload) {
  const objectUrl = URL.createObjectURL(file.blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = file.fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function ReportFilePreview({
  previewUrl,
  report,
  alt,
  loadingLabel,
  errorLabel,
  retryLabel,
  unsupportedLabel,
  onRetry,
  isRetrying,
}: {
  previewUrl: string;
  report: StudentReport;
  alt: string;
  loadingLabel: string;
  errorLabel: string;
  retryLabel: string;
  unsupportedLabel: string;
  onRetry: () => void;
  isRetrying: boolean;
}) {
  const [status, setStatus] = useState<PreviewStatus>("loading");
  const kind = getPreviewKind(report);

  const feedback =
    status === "loading" ? (
      <div
        className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-100 text-center"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="mb-3 size-8 animate-spin text-sky-500" aria-hidden="true" />
        <p className="text-xs font-semibold text-slate-500">{loadingLabel}</p>
      </div>
    ) : status === "error" ? (
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50 px-6 text-center">
        <AlertCircle className="mb-3 size-10 text-rose-300" aria-hidden="true" />
        <p className="text-xs font-semibold text-slate-600">{errorLabel}</p>
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={`size-3.5 ${isRetrying ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {retryLabel}
        </button>
      </div>
    ) : null;

  if (kind === "image") {
    return (
      <div className="relative min-h-72 bg-slate-100">
        {feedback}
        {/* Signed report URLs are dynamic and expire, so they cannot use Next image optimization. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={previewUrl}
          alt={alt}
          onLoad={() => setStatus("ready")}
          onError={() => setStatus("error")}
          className={`max-h-[50dvh] min-h-72 w-full bg-slate-100 object-contain transition-opacity duration-200 ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }

  if (kind === "pdf") {
    return (
      <div className="relative h-[52dvh] min-h-80 bg-white overflow-hidden rounded-xl">
        {feedback}
        <iframe
          src={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
          title={alt}
          onLoad={() => setStatus("ready")}
          className={`h-[calc(100%+24px)] w-[calc(100%+24px)] -mr-[24px] -mb-[24px] bg-white border-0 transition-opacity duration-200 ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-64 flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <FileText className="mb-3 size-11 text-slate-300" aria-hidden="true" />
      <p className="text-xs font-semibold leading-relaxed text-slate-500">
        {unsupportedLabel}
      </p>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="animate-pulse space-y-4 py-2" aria-hidden="true">
      <div className="h-12 w-3/4 rounded-2xl bg-slate-100" />
      <div className="h-[46dvh] min-h-72 rounded-3xl bg-slate-100" />
      <div className="h-12 rounded-2xl bg-slate-100" />
    </div>
  );
}

export function ReportDetailSheet({
  open,
  reportId,
  summaryReport,
  onClose,
}: ReportDetailSheetProps) {
  const { t, lang } = useTranslation();
  const {
    data: detailReport,
    isLoading,
    isFetching,
    isError,
    isPlaceholderData,
    refetch,
  } = useStudentReport(reportId);
  const report = mergeReportDetail(summaryReport, detailReport);
  const downloadReport = useDownloadStudentReport();
  const previewUrl = !isPlaceholderData ? getPreviewUrl(detailReport) : null;

  const handleDownload = async () => {
    if (!report) return;

    try {
      const reportFile = await downloadReport.mutateAsync({
        reportId: report.id,
        originalName: report.original_name,
      });
      saveReportFile(reportFile);
      toast.success(t("student_raport_download_success"), {
        description: reportFile.fileName,
      });
    } catch (error) {
      toast.error(t("student_raport_download_error"), {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      labelledBy="student-report-detail-title"
      className="max-h-[86dvh]"
    >
      <div className="max-h-[calc(86dvh-3.5rem)] overflow-y-auto overscroll-contain pr-1 pb-[max(0px,env(safe-area-inset-bottom))]">
        {!report && isLoading ? (
          <div role="status" aria-live="polite">
            <h2 id="student-report-detail-title" className="sr-only">
              {t("student_raport_detail_title")}
            </h2>
            <span className="sr-only">{t("student_raport_detail_loading")}</span>
            <DetailSkeleton />
          </div>
        ) : !report && isError ? (
          <div className="flex flex-col items-center py-8 text-center">
            <AlertCircle className="mb-3 size-10 text-rose-300" aria-hidden="true" />
            <h2 id="student-report-detail-title" className="text-base font-bold text-slate-900">
              {t("student_raport_detail_error")}
            </h2>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {t("student_raport_retry")}
            </button>
          </div>
        ) : report ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 pr-10">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <FileText className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 pt-0.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-600">
                  {t("student_raport_detail_title")}
                </p>
                <h2
                  id="student-report-detail-title"
                  className="mt-0.5 truncate text-base font-black text-slate-900"
                >
                  {getReportTitle(report, lang)}
                </h2>
                <p className="mt-1 truncate text-[11px] font-medium text-slate-400">
                  {getReportDateRangeLabel(report, lang)}
                </p>
              </div>
            </div>

            {isError ? (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-100 bg-amber-50 p-3 text-amber-900">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold">
                    {t("student_raport_detail_error")}
                  </p>
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    className="mt-1 cursor-pointer text-[11px] font-bold text-amber-800 underline underline-offset-2 disabled:opacity-60"
                  >
                    {t("student_raport_retry")}
                  </button>
                </div>
              </div>
            ) : null}

            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-inner">
              {(isLoading || isPlaceholderData) && !previewUrl ? (
                <div
                  className="flex h-[46dvh] min-h-72 flex-col items-center justify-center text-center"
                  role="status"
                  aria-live="polite"
                >
                  <Loader2 className="mb-3 size-8 animate-spin text-sky-500" aria-hidden="true" />
                  <p className="text-xs font-semibold text-slate-500">
                    {t("student_raport_preview_loading")}
                  </p>
                </div>
              ) : previewUrl ? (
                <ReportFilePreview
                  key={previewUrl}
                  previewUrl={previewUrl}
                  report={report}
                  alt={t("student_raport_preview_alt")}
                  loadingLabel={t("student_raport_preview_loading")}
                  errorLabel={t("student_raport_preview_error")}
                  retryLabel={t("student_raport_retry")}
                  unsupportedLabel={t("student_raport_preview_unavailable")}
                  onRetry={() => void refetch()}
                  isRetrying={isFetching}
                />
              ) : (
                <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
                  <FileText className="mb-3 size-11 text-slate-300" aria-hidden="true" />
                  <p className="text-xs font-semibold leading-relaxed text-slate-500">
                    {t("student_raport_preview_unavailable")}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={downloadReport.isPending}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-sky-600 px-4 text-sm font-bold text-white shadow-lg shadow-sky-600/20 transition-all hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloadReport.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="size-4" aria-hidden="true" />
              )}
              {downloadReport.isPending
                ? t("student_raport_downloading")
                : t("student_raport_download")}
            </button>
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}
