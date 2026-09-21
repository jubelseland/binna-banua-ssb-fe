"use client";

import React from "react";
import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Eye,
  ExternalLink,
  FileText,
  Loader2,
  XCircle,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { getInlinePreviewUrl } from "../_utils";
import type { IzinRequest, ViewScope } from "../_utils";

interface CoachIzinCardProps {
  req: IzinRequest;
  viewScope: ViewScope;
  isBusy: boolean;
  isAdmin?: boolean;
  isCoach?: boolean;
  onSelect: () => void;
  onApprove: (id: string, name: string) => void;
  onReject: (id: string, name: string) => void;
}

export function CoachIzinCard({
  req,
  viewScope,
  isBusy,
  isAdmin = false,
  isCoach = false,
  onSelect,
  onApprove,
  onReject,
}: CoachIzinCardProps) {
  const { t } = useTranslation();
  const isPending = req.status === "pending";
  const isApproved = req.status === "disetujui";
  // Untuk cuti pegawai: HANYA employee yang memiliki peran admin yang berwenang menyetujui.
  // Untuk izin siswa: HANYA pelatih (coach) atau admin yang berwenang menyetujui.
  // Employee biasa (tanpa peran admin) TIDAK BISA menyetujui cuti pegawai maupun izin siswa.
  const canApprove =
    isPending &&
    (viewScope === "siswa" ? Boolean(isCoach || isAdmin) : Boolean(isAdmin));

  return (
    <div
      onClick={onSelect}
      className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs hover:shadow-md transition-all duration-200 relative overflow-hidden cursor-pointer group"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {viewScope === "siswa" ? (
            <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-700 border border-sky-100/80 flex items-center justify-center font-extrabold text-sm shrink-0 shadow-2xs">
              {req.name.charAt(0).toUpperCase()}
            </div>
          ) : (
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100/80 flex items-center justify-center shrink-0 shadow-2xs">
              <Briefcase className="w-5 h-5" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-[15px] font-extrabold text-slate-800 leading-tight truncate">
                {req.name}
              </h3>
              {req.ku && (
                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-100/80 px-2 py-0.5 rounded-md">
                  {req.ku}
                </span>
              )}
              {viewScope === "siswa" && req.type && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                    req.type.toLowerCase().includes("sakit")
                      ? "bg-amber-50 text-amber-700 border-amber-200/70"
                      : "bg-blue-50 text-blue-700 border-blue-200/70"
                  }`}
                >
                  {req.type}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500 flex-wrap">
              <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{req.date}</span>
                <span className="text-slate-300">•</span>
                <span className="bg-slate-100 text-slate-700 font-bold px-1.5 py-0.5 rounded text-[10px]">
                  {req.duration}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Status Badge */}
        <div className="shrink-0">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border shadow-2xs ${
              isPending
                ? "bg-amber-50 text-amber-700 border-amber-200/80"
                : isApproved
                ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                : "bg-rose-50 text-rose-700 border-rose-200/80"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                isPending ? "bg-amber-500 animate-pulse" : isApproved ? "bg-emerald-500" : "bg-rose-500"
              }`}
            />
            {t(
              `leave_status_${
                req.status === "disetujui"
                  ? "approved"
                  : req.status === "ditolak"
                  ? "rejected"
                  : "pending"
              }`
            )}
          </span>
        </div>
      </div>

      {/* Reason & Attachment Box */}
      <div className="bg-slate-50/80 border border-slate-100 rounded-2xl p-3 mb-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <FileText className="w-3 h-3 text-slate-400" />
            Keterangan
          </span>
          {req.documentUrl && (
            <a
              href={getInlinePreviewUrl(req.documentUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-white hover:bg-sky-50 border border-sky-100 px-2.5 py-0.5 rounded-lg transition-colors shadow-2xs cursor-pointer active:scale-95"
            >
              <span>Lihat Dokumen</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        <p className="text-xs text-slate-700 font-medium leading-relaxed bg-white p-2.5 rounded-xl border border-slate-100/90 line-clamp-2">
          {req.reason || "Tidak ada keterangan tertulis."}
        </p>
      </div>

      {/* Footer Action */}
      {canApprove ? (
        <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className="flex-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs active:scale-[0.98]"
          >
            <Eye className="w-4 h-4 text-slate-400" />
            <span>Detail</span>
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={(e) => {
              e.stopPropagation();
              onApprove(req.id, req.name);
            }}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-sm shadow-blue-600/20 cursor-pointer active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {isBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>{t("coach_leave_approve") || "Setujui"}</span>
              </>
            )}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={(e) => {
              e.stopPropagation();
              onReject(req.id, req.name);
            }}
            className="w-10 h-10 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 rounded-xl flex items-center justify-center text-rose-600 transition-all shrink-0 cursor-pointer active:scale-[0.98] disabled:opacity-50"
            title={t("coach_leave_reject") || "Tolak Permohonan"}
          >
            <XCircle className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-500 flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isPending
                  ? "bg-amber-500 animate-pulse"
                  : isApproved
                  ? "bg-emerald-500"
                  : "bg-rose-500"
              }`}
            />
            {isPending
              ? "Menunggu Persetujuan"
              : isApproved
              ? "Disetujui"
              : "Ditolak"}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className="font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 py-1 px-2.5 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Lihat Detail</span>
          </button>
        </div>
      )}
    </div>
  );
}
