"use client";

import React, { useState } from "react";
import { Loader2, FileText, Download } from "lucide-react";
import { getInlinePreviewUrl } from "../_utils";

interface LeaveDocumentPreviewSectionProps {
  documentUrl?: string | null;
  title?: string;
  tone?: "sky" | "blue";
}

export function LeaveDocumentPreviewSection({
  documentUrl,
  title = "Berkas Lampiran Izin",
  tone = "sky",
}: LeaveDocumentPreviewSectionProps) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  if (!documentUrl) {
    return (
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Bukti Dokumen / Surat
        </span>
        <div className="p-3.5 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-center">
          <p className="text-[11px] text-slate-400 font-medium">Tidak ada berkas lampiran yang diunggah.</p>
        </div>
      </div>
    );
  }

  const inlineUrl = getInlinePreviewUrl(documentUrl);
  const isPdf = documentUrl.toLowerCase().includes(".pdf");
  const isSky = tone === "sky";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Bukti Dokumen / Surat
        </span>
        <span className="text-[10px] font-medium text-slate-400">
          Pratinjau Dokumen
        </span>
      </div>

      {/* Inline Preview Container */}
      <div className="rounded-2xl border border-slate-200 bg-slate-100/80 overflow-hidden shadow-inner p-2.5 space-y-2.5">
        {isPdf ? (
          <div className="w-full h-72 rounded-xl overflow-hidden bg-white border border-slate-200 relative">
            <iframe
              src={`${inlineUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
              title={title}
              className="w-[calc(100%+24px)] h-[calc(100%+24px)] -mr-[24px] -mb-[24px] border-0 bg-white"
            />
          </div>
        ) : (
          <div className="relative min-h-[180px] max-h-72 w-full flex items-center justify-center bg-white rounded-xl overflow-hidden border border-slate-200">
            {loading && !loadError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 text-slate-400 space-y-1.5">
                <Loader2 className="w-6 h-6 animate-spin text-sky-500" />
                <span className="text-[11px] font-medium">Memuat pratinjau berkas...</span>
              </div>
            )}

            {loadError ? (
              <div className="p-6 text-center space-y-1.5">
                <FileText className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-semibold text-slate-600">Pratinjau tidak dapat dimuat langsung</p>
                <p className="text-[10px] text-slate-400">Silakan unduh dokumen untuk melihat isi berkas.</p>
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={inlineUrl}
                alt={title}
                onLoad={() => setLoading(false)}
                onError={() => {
                  setLoading(false);
                  setLoadError(true);
                }}
                className={`max-h-72 w-full object-contain rounded-lg transition-opacity duration-200 ${
                  loading ? "opacity-0" : "opacity-100"
                }`}
              />
            )}
          </div>
        )}

        {/* Tombol Unduh Dokumen */}
        <a
          href={documentUrl}
          download
          target="_blank"
          rel="noopener noreferrer"
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-xs active:scale-[0.99] ${
            isSky
              ? "bg-white hover:bg-sky-50 text-sky-700 border border-sky-200"
              : "bg-white hover:bg-blue-50 text-blue-700 border border-blue-200"
          }`}
        >
          <Download className="w-4 h-4" />
          <span>Unduh Dokumen</span>
        </a>
      </div>
    </div>
  );
}
