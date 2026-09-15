"use client";

import { useState } from "react";
import { AlertCircle, FileText, Loader2, RefreshCw } from "lucide-react";
import type { StudentReport } from "@/lib/api/reports/reports.schemas";
import { getReportPreviewKind } from "../_utils/report-preview";

type PreviewStatus = "loading" | "ready" | "error";

export function ReportFilePreview({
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
  const kind = getReportPreviewKind(report);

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
      <div className="relative min-h-72 overflow-hidden bg-white">
        {feedback}
        {/* Signed report URLs expire, so they cannot use Next image optimization. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={previewUrl}
          alt={alt}
          onLoad={() => setStatus("ready")}
          onError={() => setStatus("error")}
          className={`max-h-[70dvh] min-h-72 w-full bg-white object-contain transition-opacity duration-200 ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }

  if (kind === "pdf") {
    return (
      <div className="relative isolate h-[68dvh] min-h-96 overflow-hidden bg-white">
        {feedback}
        <iframe
          src={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=0&statusbar=0&messages=0&view=FitH`}
          title={alt}
          scrolling="no"
          onLoad={() => setStatus("ready")}
          className={`absolute border-0 bg-white outline-none transition-opacity duration-200 ${
            status === "ready" ? "opacity-100" : "opacity-0"
          }`}
          style={{
            top: -6,
            left: -6,
            width: "calc(100% + 50px)",
            height: "calc(100% + 24px)",
            overflow: "hidden",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-1 shadow-[inset_0_0_0_3px_white]"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-64 flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <FileText className="mb-3 size-11 text-slate-300" aria-hidden="true" />
      <p className="text-xs font-semibold leading-relaxed text-slate-500">{unsupportedLabel}</p>
    </div>
  );
}
