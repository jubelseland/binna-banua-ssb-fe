"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  FileText,
  CalendarDays,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  X,
  ExternalLink,
  Eye,
  Plus,
  Briefcase,
  Trash2,
  Download,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { getApiBaseUrl } from "@/lib/auth/config";
import {
  useCoachStudentLeaves,
  useCoachStudentLeaveDetail,
  useApproveStudentLeave,
  useRejectStudentLeave,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeLeaves,
  useEmployeeLeaveDetail,
  useCancelEmployeeLeave,
} from "@/lib/api/employee/use-employee";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { CreateEmployeeLeaveModal } from "@/components/features/employee/create-employee-leave-modal";
import {
  useUnreadStudentLeavesCount,
  useUnreadEmployeeLeavesCount,
  markStudentLeavesAsSeen,
  markEmployeeLeavesAsSeen,
} from "@/lib/utils/coach-notification-tracker";

type IzinStatus = "pending" | "disetujui" | "ditolak";

interface IzinRequest {
  id: string;
  name: string;
  ku: string;
  type: string;
  duration: string;
  reason: string;
  date: string;
  status: IzinStatus;
  documentUrl?: string | null;
  reviewNotes?: string | null;
  timestamp?: number;
}

function isUuidString(str?: string | null): boolean {
  if (!str || typeof str !== "string") return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str.trim());
}

function getInlinePreviewUrl(rawUrl?: string | null): string {
  if (!rawUrl?.trim()) return "#";
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) return trimmed;
  if (trimmed.startsWith("/api/pwa-media")) return trimmed;
  return `/api/pwa-media?url=${encodeURIComponent(trimmed)}`;
}

function calculateAgeFromBirthDate(birthDateStr?: string | null): number | null {
  if (!birthDateStr || typeof birthDateStr !== "string") return null;
  const birth = new Date(birthDateStr);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 3 && age <= 60 ? age : null;
}

function extractLeaveStatus(item: any): IzinStatus {
  if (!item) return "pending";

  const raw =
    (typeof item === "string" ? item : null) ??
    item.status?.value ??
    item.status?.name ??
    item.status?.status ??
    item.status?.code ??
    (typeof item.status === "string" ? item.status : null) ??
    item.status_code ??
    item.approval_status ??
    item.leave_status ??
    item.admin_approval_status ??
    item.coach_approval_status ??
    "";

  const s = String(raw).toLowerCase().trim();

  if (
    s.includes("approv") ||
    s.includes("setuju") ||
    s.includes("terima") ||
    s.includes("accept") ||
    s.includes("valid") ||
    s.includes("verified") ||
    s.includes("done") ||
    s.includes("completed") ||
    Boolean(item.is_approved) ||
    Boolean(item.approved_at) ||
    Boolean(item.admin_approved_at) ||
    Boolean(item.coach_approved_at)
  ) {
    return "disetujui";
  }

  if (
    s.includes("reject") ||
    s.includes("tolak") ||
    s.includes("declin") ||
    s.includes("cancel") ||
    s.includes("batal") ||
    Boolean(item.is_rejected) ||
    Boolean(item.rejected_at)
  ) {
    return "ditolak";
  }

  return "pending";
}

function parseLeaveItem(item: any): IzinRequest {
  const student = item.student || item.user || {};
  const studentUser = student.user || {};
  const studentName =
    studentUser.name ||
    student.name ||
    student.full_name ||
    student.nama ||
    item.student_name ||
    item.student_full_name ||
    item.name ||
    item.title ||
    "Siswa";

  // 1. Akumulasi / kalkulasi kelompok usia dari birth_date
  const rawBirthDate =
    item.birth_date ||
    item.date_of_birth ||
    item.tanggal_lahir ||
    item.dob ||
    student.birth_date ||
    student.date_of_birth ||
    student.tanggal_lahir ||
    student.dob ||
    student.profile?.birth_date ||
    student.profile?.date_of_birth ||
    student.student_profile?.birth_date ||
    student.student_profile?.date_of_birth ||
    studentUser.birth_date ||
    studentUser.date_of_birth ||
    null;

  const calculatedAge = calculateAgeFromBirthDate(rawBirthDate);
  const calculatedKu = calculatedAge ? `U-${calculatedAge}` : "";

  // 2. Format kelompok usia & regu skuad
  const squad = item.squad || student.squad || {};
  const ageClass =
    item.age_class ||
    student.age_class ||
    squad.age_class ||
    item.ageClass ||
    student.ageClass ||
    squad.ageClass ||
    {};

  let rawAgeClassName =
    ageClass.name ||
    ageClass.title ||
    ageClass.code ||
    item.age_class_name ||
    student.age_class_name ||
    squad.age_class_name ||
    item.age_group ||
    student.age_group ||
    student.age_category ||
    student.ku ||
    item.ku ||
    "";

  if (isUuidString(rawAgeClassName)) {
    rawAgeClassName = "";
  }

  let ageClassName = "";
  if (calculatedKu) {
    ageClassName = calculatedKu;
  } else if (rawAgeClassName) {
    if (/^\d+$/.test(rawAgeClassName.trim())) {
      ageClassName = `U-${rawAgeClassName.trim()}`;
    } else {
      ageClassName = rawAgeClassName;
    }
  }

  const rawSquadTitle =
    (squad.name && !isUuidString(squad.name) ? squad.name : "") ||
    (squad.nama && !isUuidString(squad.nama) ? squad.nama : "") ||
    (item.squad_name && !isUuidString(item.squad_name) ? item.squad_name : "") ||
    (student.squad_name && !isUuidString(student.squad_name) ? student.squad_name : "") ||
    "";

  let squadName = "";
  if (ageClassName && rawSquadTitle && !rawSquadTitle.toLowerCase().includes(ageClassName.toLowerCase())) {
    squadName = `${ageClassName} - ${rawSquadTitle}`;
  } else if (ageClassName) {
    squadName = ageClassName;
  } else if (rawSquadTitle) {
    squadName = rawSquadTitle;
  } else {
    squadName = "Siswa SSB";
  }

  const rawType = String(item.type || item.leave_type || item.category || "").toLowerCase();
  const type = rawType.includes("sakit") || rawType.includes("sick") ? "Sakit" : "Izin";

  const status = extractLeaveStatus(item);

  let dateStr = "";
  let durationStr = "1 Hari";

  if (item.start_date && item.end_date) {
    try {
      const start = new Date(item.start_date);
      const end = new Date(item.end_date);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      durationStr = `${diffDays} Hari`;
      dateStr = `${start.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - ${end.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
    } catch {
      dateStr = `${item.start_date} - ${item.end_date}`;
    }
  } else if (item.date) {
    dateStr = String(item.date);
    durationStr = item.duration ? `${item.duration} Hari` : "1 Hari";
  } else if (item.start_date) {
    dateStr = String(item.start_date);
    durationStr = item.duration ? `${item.duration} Hari` : "1 Hari";
  } else if (item.created_at) {
    try {
      dateStr = new Date(item.created_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      dateStr = String(item.created_at);
    }
  }

  const rawDoc =
    item.document_url ||
    item.attachment_url ||
    item.file_url ||
    item.attachment ||
    item.attachment_path ||
    item.file_path ||
    item.photo_url ||
    item.letter_url ||
    null;

  let documentUrl: string | null = null;
  if (rawDoc && typeof rawDoc === "string" && rawDoc.trim()) {
    const trimmed = rawDoc.trim();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("blob:") ||
      trimmed.startsWith("data:")
    ) {
      documentUrl = trimmed;
    } else {
      const baseUrl = getApiBaseUrl();
      if (trimmed.startsWith("/storage/")) {
        documentUrl = `${baseUrl}${trimmed}`;
      } else if (trimmed.startsWith("storage/")) {
        documentUrl = `${baseUrl}/${trimmed}`;
      } else if (trimmed.startsWith("/")) {
        documentUrl = `${baseUrl}/storage${trimmed}`;
      } else {
        documentUrl = `${baseUrl}/storage/${trimmed}`;
      }
    }
  }

  const rawCreatedAt = item.created_at || item.start_date || item.date || item.updated_at || null;
  let timestamp = 0;
  if (rawCreatedAt) {
    const parsed = new Date(rawCreatedAt).getTime();
    if (!isNaN(parsed)) timestamp = parsed;
  }

  const rawReviewNotes =
    item.review_notes ||
    item.notes_review ||
    item.rejection_reason ||
    item.approval_notes ||
    item.review_note ||
    null;

  return {
    id: String(item.id),
    name: studentName,
    ku: squadName,
    type,
    duration: item.duration || durationStr,
    reason: item.reason || item.notes || item.keterangan || item.description || "Tidak ada keterangan tertulis.",
    date: dateStr,
    status,
    documentUrl,
    reviewNotes: rawReviewNotes,
    timestamp,
  };
}

function parseEmployeeLeaveItem(item: any): IzinRequest {
  const status = extractLeaveStatus(item);

  let dateStr = "";
  let durationStr = "1 Hari";

  if (item.start_date && item.end_date) {
    try {
      const start = new Date(item.start_date);
      const end = new Date(item.end_date);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      durationStr = `${diffDays} Hari`;
      dateStr = `${start.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - ${end.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
    } catch {
      dateStr = `${item.start_date} - ${item.end_date}`;
    }
  } else if (item.date) {
    dateStr = String(item.date);
    durationStr = item.duration ? `${item.duration} Hari` : "1 Hari";
  } else if (item.start_date) {
    dateStr = String(item.start_date);
    durationStr = item.duration ? `${item.duration} Hari` : "1 Hari";
  } else if (item.created_at) {
    try {
      dateStr = new Date(item.created_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      dateStr = String(item.created_at);
    }
  }

  const rawDoc =
    item.document_url ||
    item.attachment_url ||
    item.file_url ||
    item.attachment ||
    item.attachment_path ||
    item.file_path ||
    null;

  let documentUrl: string | null = null;
  if (rawDoc && typeof rawDoc === "string" && rawDoc.trim()) {
    const trimmed = rawDoc.trim();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("blob:") ||
      trimmed.startsWith("data:")
    ) {
      documentUrl = trimmed;
    } else {
      const baseUrl = getApiBaseUrl();
      if (trimmed.startsWith("/storage/")) {
        documentUrl = `${baseUrl}${trimmed}`;
      } else if (trimmed.startsWith("storage/")) {
        documentUrl = `${baseUrl}/${trimmed}`;
      } else if (trimmed.startsWith("/")) {
        documentUrl = `${baseUrl}/storage${trimmed}`;
      } else {
        documentUrl = `${baseUrl}/storage/${trimmed}`;
      }
    }
  }

  const empName =
    item.employee?.full_name ||
    item.employee?.name ||
    item.user?.name ||
    item.user?.full_name ||
    item.employee_name ||
    item.name ||
    "Pengajuan Cuti";

  const rawEmpCreatedAt = item.created_at || item.start_date || item.date || item.updated_at || null;
  let timestamp = 0;
  if (rawEmpCreatedAt) {
    const parsed = new Date(rawEmpCreatedAt).getTime();
    if (!isNaN(parsed)) timestamp = parsed;
  }

  const rawEmpReviewNotes =
    item.review_notes ||
    item.notes_review ||
    item.rejection_reason ||
    item.approval_notes ||
    item.review_note ||
    null;

  return {
    id: String(item.id || Math.random()),
    name: empName,
    ku: "Cuti Pegawai",
    type: "Cuti",
    duration: item.duration || durationStr,
    reason: item.reason || item.notes || item.keterangan || item.description || "Tidak ada keterangan tertulis.",
    date: dateStr,
    status,
    documentUrl,
    reviewNotes: rawEmpReviewNotes,
    timestamp,
  };
}

function LeaveDocumentPreviewSection({
  documentUrl,
  title = "Berkas Lampiran Izin",
  tone = "sky",
}: {
  documentUrl?: string | null;
  title?: string;
  tone?: "sky" | "blue";
}) {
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

function StudentLeaveDetailModal({
  leaveId,
  onClose,
  onApprove,
  onReject,
  isBusy,
}: {
  leaveId: string;
  onClose: () => void;
  onApprove: (id: string, name: string, notes?: string) => Promise<void>;
  onReject: (id: string, name: string, reason?: string) => Promise<void>;
  isBusy: boolean;
}) {
  const { data: rawDetail, isLoading } = useCoachStudentLeaveDetail(leaveId);
  const [reviewNotes, setReviewNotes] = useState("");

  const detail: IzinRequest | null = useMemo(() => {
    if (!rawDetail) return null;
    return parseLeaveItem(rawDetail);
  }, [rawDetail]);

  const rawItem = rawDetail as any;
  const student = rawItem?.student || rawItem?.user || {};
  const nisn = student?.nisn || rawItem?.nisn || null;
  const parentContact = student?.emergency_contact || student?.parent_phone || student?.phone || null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-center pointer-events-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* PWA Shell Container: aligns perfectly with max-w-md bottom sheet drawer */}
      <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10">
        <div
          className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.2)] border-t border-slate-100 max-h-[90vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle Bar */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Header */}
          <div className="px-5 pt-3.5 pb-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                  Detail Pengajuan Izin Siswa
                </h2>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* CONTENT */}
          <div className="p-5 overflow-y-auto flex-1 space-y-4 text-slate-700">
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
                <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
                <span className="text-xs font-medium">Memuat detail izin dari server...</span>
              </div>
            ) : detail ? (
              <>
                {/* STATUS & TIPE */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                        detail.type === "Sakit"
                          ? "bg-orange-50 text-orange-600 border-orange-200"
                          : "bg-sky-50 text-sky-600 border-sky-200"
                      }`}
                    >
                      {detail.type}
                    </span>
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200">
                      {detail.duration}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border shadow-xs ${
                      detail.status === "pending"
                        ? "bg-amber-100 text-amber-700 border-amber-200"
                        : detail.status === "disetujui"
                        ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                        : "bg-rose-100 text-rose-700 border-rose-200"
                    }`}
                  >
                    {detail.status === "disetujui" ? "Disetujui" : detail.status === "ditolak" ? "Ditolak" : "Menunggu"}
                  </span>
                </div>

                {/* SISWA CARD */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-base border border-sky-200 shrink-0">
                    {detail.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800 truncate">{detail.name}</h4>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-500 mt-0.5">
                      <span className="font-semibold text-sky-600">{detail.ku}</span>
                      {nisn && (
                        <>
                          <span>•</span>
                          <span>NISN: {nisn}</span>
                        </>
                      )}
                    </div>
                    {parentContact && (
                      <p className="text-[10px] text-slate-400 mt-0.5">Kontak: {parentContact}</p>
                    )}
                  </div>
                </div>

                {/* TANGGAL */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Periode Izin</span>
                  <p className="text-xs font-bold text-slate-800 flex items-center">
                    <CalendarDays className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
                    {detail.date}
                  </p>
                </div>

                {/* ALASAN */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Keterangan / Alasan</span>
                  <p className="text-xs text-slate-700 leading-relaxed font-medium bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    &quot;{detail.reason}&quot;
                  </p>
                </div>

                {/* CATATAN PENINJAUAN (INPUT ATAU RIWAYAT) */}
                {detail.status === "pending" ? (
                  <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Catatan Peninjauan (review_notes)
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Opsional</span>
                    </div>
                    <textarea
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      placeholder="Tambahkan catatan persetujuan atau alasan penolakan izin..."
                      rows={2}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all resize-none"
                    />
                  </div>
                ) : detail.reviewNotes ? (
                  <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Catatan Peninjauan (review_notes)
                    </span>
                    <p className="text-xs text-slate-700 font-medium leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      &quot;{detail.reviewNotes}&quot;
                    </p>
                  </div>
                ) : null}

                {/* LAMPIRAN BERKAS / DOKUMEN */}
                <LeaveDocumentPreviewSection
                  documentUrl={detail.documentUrl}
                  title="Berkas Lampiran Izin"
                  tone="sky"
                />
              </>
            ) : (
              <div className="py-8 text-center text-slate-400">
                <p className="text-xs">Data detail izin tidak ditemukan.</p>
              </div>
            )}
          </div>

          {/* FOOTER ACTIONS */}
          <div className="p-4 sm:p-5 pb-6 sm:pb-5 border-t border-slate-100 bg-slate-50/80 flex items-center space-x-3 shrink-0">
            {detail?.status === "pending" ? (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    await onReject(detail.id, detail.name, reviewNotes.trim() || undefined);
                    onClose();
                  }}
                  className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Tolak</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    await onApprove(detail.id, detail.name, reviewNotes.trim() || undefined);
                    onClose();
                  }}
                  className="flex-2 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1.5"
                >
                  {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Setujui Izin</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmployeeLeaveDetailModal({
  leaveId,
  initialData,
  onClose,
  onCanceled,
}: {
  leaveId: string;
  initialData?: IzinRequest | null;
  onClose: () => void;
  onCanceled: () => void;
}) {
  const { data: rawDetail, isLoading: isQueryLoading } = useEmployeeLeaveDetail(leaveId, {
    enabled: Boolean(leaveId && !initialData),
  });
  const cancelMutation = useCancelEmployeeLeave();
  const [isCanceling, setIsCanceling] = useState(false);

  const detail: IzinRequest | null = useMemo(() => {
    if (initialData) return initialData;
    if (!rawDetail) return null;
    return parseEmployeeLeaveItem(rawDetail);
  }, [initialData, rawDetail]);

  const isLoading = !initialData && isQueryLoading;

  const handleCancel = async () => {
    if (!confirm("Apakah Anda yakin ingin membatalkan permohonan cuti ini?")) return;
    setIsCanceling(true);
    const toastId = toast.loading("Membatalkan pengajuan cuti...");
    try {
      await cancelMutation.mutateAsync(leaveId);
      toast.success("Pengajuan cuti berhasil dibatalkan.", { id: toastId });
      onCanceled();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Gagal membatalkan pengajuan cuti.", { id: toastId });
    } finally {
      setIsCanceling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex justify-center pointer-events-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* PWA Shell Container: aligns perfectly with max-w-md bottom sheet drawer */}
      <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10">
        <div
          className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.2)] border-t border-slate-100 max-h-[90vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle Bar */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Header */}
          <div className="px-5 pt-3.5 pb-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <Briefcase className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                  Detail Pengajuan Cuti
                </h2>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* CONTENT */}
          <div className="p-5 overflow-y-auto flex-1 space-y-4 text-slate-700">
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
                <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
                <span className="text-xs font-medium">Memuat detail cuti dari server...</span>
              </div>
            ) : detail ? (
              <>
                {/* STATUS & TIPE */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-800 bg-slate-100 px-3 py-1 rounded-xl border border-slate-200">
                      {detail.type}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100/70 px-2.5 py-1 rounded-xl">
                      {detail.duration}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-xl border shadow-xs ${
                      detail.status === "pending"
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : detail.status === "disetujui"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : "bg-rose-100 text-rose-800 border-rose-200"
                    }`}
                  >
                    {detail.status === "pending"
                      ? "Menunggu"
                      : detail.status === "disetujui"
                      ? "Disetujui"
                      : "Ditolak"}
                  </span>
                </div>

                {/* RENTANG WAKTU */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <CalendarDays className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Periode Cuti / Izin
                    </span>
                    <span className="text-xs font-bold text-slate-800">{detail.date}</span>
                  </div>
                </div>

                {/* ALASAN / KETERANGAN */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Alasan / Keperluan
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed font-medium bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    &quot;{detail.reason}&quot;
                  </p>
                </div>

                {/* RIWAYAT CATATAN PENINJAUAN */}
                {detail.reviewNotes && (
                  <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Catatan Peninjauan (review_notes)
                    </span>
                    <p className="text-xs text-slate-700 font-medium leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      &quot;{detail.reviewNotes}&quot;
                    </p>
                  </div>
                )}

                {/* LAMPIRAN BERKAS / SURAT */}
                <LeaveDocumentPreviewSection
                  documentUrl={detail.documentUrl}
                  title="Berkas Lampiran Cuti"
                  tone="blue"
                />
              </>
            ) : (
              <div className="py-8 text-center text-slate-400">
                <p className="text-xs">Data detail cuti tidak ditemukan.</p>
              </div>
            )}
          </div>

          {/* FOOTER ACTIONS */}
          <div className="p-4 sm:p-5 pb-6 sm:pb-5 border-t border-slate-100 bg-slate-50/80 flex items-center space-x-3 shrink-0">
            {detail?.status === "pending" && (
              <button
                type="button"
                disabled={isCanceling}
                onClick={handleCancel}
                className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1"
              >
                {isCanceling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>Batalkan Pengajuan</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`${
                detail?.status === "pending" ? "flex-1" : "w-full"
              } py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer`}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CoachIzinPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  // Mode tampilan: "siswa" (pelatih review izin siswa) atau "pegawai" (pegawai ajukan & riwayat cuti)
  const [viewScope, setViewScope] = useState<"siswa" | "pegawai">("siswa");
  const [isCreateLeaveOpen, setIsCreateLeaveOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<"semua" | IzinStatus>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLeaveId, setSelectedLeaveId] = useState<string | null>(null);
  const [selectedEmployeeLeaveId, setSelectedEmployeeLeaveId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Ambil data pengajuan izin siswa real dari API (GET /pwa/employee/student-leaves)
  const {
    data: rawLeaves,
    isLoading: isLoadingStudentLeaves,
    refetch: refetchStudentLeaves,
    isRefetching: isRefetchingStudentLeaves,
  } = useCoachStudentLeaves(undefined, { enabled: true });

  // Ambil data cuti/izin pegawai real dari API (GET /pwa/employee/leaves)
  const {
    data: rawEmployeeLeaves,
    isLoading: isLoadingEmpLeaves,
    refetch: refetchEmpLeaves,
    isRefetching: isRefetchingEmpLeaves,
  } = useEmployeeLeaves(undefined, { enabled: true });

  const approveMutation = useApproveStudentLeave();
  const rejectMutation = useRejectStudentLeave();

  const studentRequests: IzinRequest[] = useMemo(() => {
    if (!rawLeaves) return [];
    let list: any[] = [];
    if (Array.isArray(rawLeaves)) {
      list = rawLeaves;
    } else if (Array.isArray((rawLeaves as any)?.data)) {
      list = (rawLeaves as any).data;
    } else if (Array.isArray((rawLeaves as any)?.data?.data)) {
      list = (rawLeaves as any).data.data;
    } else if (Array.isArray((rawLeaves as any)?.student_leaves)) {
      list = (rawLeaves as any).student_leaves;
    } else if (Array.isArray((rawLeaves as any)?.leaves)) {
      list = (rawLeaves as any).leaves;
    } else if (Array.isArray((rawLeaves as any)?.items)) {
      list = (rawLeaves as any).items;
    }
    return list.map(parseLeaveItem);
  }, [rawLeaves]);

  const employeeRequests: IzinRequest[] = useMemo(() => {
    if (!rawEmployeeLeaves) return [];
    let list: any[] = [];
    if (Array.isArray(rawEmployeeLeaves)) {
      list = rawEmployeeLeaves;
    } else if (Array.isArray((rawEmployeeLeaves as any)?.data)) {
      list = (rawEmployeeLeaves as any).data;
    } else if (Array.isArray((rawEmployeeLeaves as any)?.data?.data)) {
      list = (rawEmployeeLeaves as any).data.data;
    } else if (Array.isArray((rawEmployeeLeaves as any)?.leaves)) {
      list = (rawEmployeeLeaves as any).leaves;
    } else if (Array.isArray((rawEmployeeLeaves as any)?.items)) {
      list = (rawEmployeeLeaves as any).items;
    }
    return list.map(parseEmployeeLeaveItem);
  }, [rawEmployeeLeaves]);

  const currentRequests = viewScope === "siswa" ? studentRequests : employeeRequests;
  const isLoading = viewScope === "siswa" ? isLoadingStudentLeaves : isLoadingEmpLeaves;
  const isRefetching = viewScope === "siswa" ? isRefetchingStudentLeaves : isRefetchingEmpLeaves;

  const handleRefresh = () => {
    if (viewScope === "siswa") {
      refetchStudentLeaves();
      toast.info("Memperbarui daftar izin siswa...");
    } else {
      refetchEmpLeaves();
      toast.info("Memperbarui daftar cuti pegawai...");
    }
  };

  const handleApprove = async (id: string, name: string, notes?: string) => {
    setProcessingId(id);
    const toastId = toast.loading(`Menyetujui izin ${name}...`);
    try {
      await approveMutation.mutateAsync({ id, notes: notes || "Disetujui oleh Pelatih" });
      await refetchStudentLeaves();
      await refetchEmpLeaves();
      toast.success(`Pengajuan izin ${name} berhasil disetujui.`, { id: toastId });
    } catch (err: any) {
      await refetchStudentLeaves();
      toast.error(err?.message || `Gagal menyetujui izin ${name}.`, { id: toastId });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string, name: string, reason?: string) => {
    setProcessingId(id);
    const toastId = toast.loading(`Menolak izin ${name}...`);
    try {
      await rejectMutation.mutateAsync({ id, reason: reason || "Ditolak oleh Pelatih" });
      await refetchStudentLeaves();
      await refetchEmpLeaves();
      toast.info(`Pengajuan izin ${name} ditolak.`, { id: toastId });
    } catch (err: any) {
      await refetchStudentLeaves();
      toast.error(err?.message || `Gagal menolak izin ${name}.`, { id: toastId });
    } finally {
      setProcessingId(null);
    }
  };

  const filteredRequests = useMemo(() => {
    let list = [...currentRequests];
    if (activeTab !== "semua") {
      list = list.filter((req) => req.status === activeTab);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (req) =>
          req.name.toLowerCase().includes(q) ||
          req.ku.toLowerCase().includes(q) ||
          req.reason.toLowerCase().includes(q) ||
          req.type.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => {
      const timeDiff = (b.timestamp || 0) - (a.timestamp || 0);
      if (timeDiff !== 0) return timeDiff;
      return String(b.id).localeCompare(String(a.id));
    });
  }, [currentRequests, activeTab, searchQuery]);

  const unreadStudentCount = useUnreadStudentLeavesCount(studentRequests);
  const unreadEmployeeCount = useUnreadEmployeeLeavesCount(employeeRequests);

  useEffect(() => {
    if (viewScope === "siswa" && studentRequests.length > 0) {
      markStudentLeavesAsSeen(studentRequests);
    }
  }, [viewScope, studentRequests]);

  useEffect(() => {
    if (viewScope === "pegawai" && employeeRequests.length > 0) {
      markEmployeeLeavesAsSeen(employeeRequests);
    }
  }, [viewScope, employeeRequests]);

  const studentPendingCount = useMemo(
    () => studentRequests.filter((r) => r.status === "pending").length,
    [studentRequests]
  );
  const employeePendingCount = useMemo(
    () => employeeRequests.filter((r) => r.status === "pending").length,
    [employeeRequests]
  );

  const pendingCount = useMemo(() => currentRequests.filter((r) => r.status === "pending").length, [currentRequests]);
  const approvedCount = useMemo(() => currentRequests.filter((r) => r.status === "disetujui").length, [currentRequests]);
  const rejectedCount = useMemo(() => currentRequests.filter((r) => r.status === "ditolak").length, [currentRequests]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* HEADER TACTICAL DARK */}
      <div className="relative bg-[#0D47A1] px-5 pt-8 pb-16 overflow-hidden shadow-md">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-start justify-between relative z-10">
          <div className="flex items-start space-x-3 flex-1 min-w-0">
            <button
              onClick={() => router.push("/pelatih/dashboard")}
              className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all shadow-sm cursor-pointer flex-shrink-0 mt-0.5"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-white tracking-tight leading-tight">
                {viewScope === "pegawai"
                  ? "Cuti & Izin Pegawai"
                  : t("coach_leave_management") || "Persetujuan Izin Siswa"}
              </h1>
              <p className="text-[11px] text-blue-200 font-medium mt-0.5 leading-snug">
                {viewScope === "pegawai"
                  ? "Kelola & ajukan permohonan izin/cuti kerja Anda"
                  : t("coach_leave_desc") || "Kelola permohonan izin & sakit siswa binaan"}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 flex-shrink-0 ml-3">
            {viewScope === "pegawai" && (
              <button
                type="button"
                onClick={() => setIsCreateLeaveOpen(true)}
                className="h-10 px-3.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-emerald-900/20 active:scale-95 transition-all cursor-pointer border border-emerald-400/50"
              >
                <Plus className="w-4 h-4" />
                <span>Ajukan</span>
              </button>
            )}

            <button
              onClick={handleRefresh}
              disabled={isRefetching}
              className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefetching ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>


        {/* TOGGLE SCOPE PILL (IZIN SISWA VS CUTI PEGAWAI) */}
        <div className="relative z-10 mt-5 flex p-1 bg-black/25 backdrop-blur-md rounded-2xl border border-white/15">
          <button
            type="button"
            onClick={() => setViewScope("siswa")}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
              viewScope === "siswa"
                ? "bg-white text-blue-900 shadow-md"
                : "text-white/80 hover:text-white"
            }`}
          >
            <span>Izin Siswa</span>
            {unreadStudentCount > 0 && (
              <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                {unreadStudentCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setViewScope("pegawai")}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
              viewScope === "pegawai"
                ? "bg-white text-blue-900 shadow-md"
                : "text-white/80 hover:text-white"
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Cuti Pegawai</span>
            {unreadEmployeeCount > 0 && (
              <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                {unreadEmployeeCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* SUMMARY STATS (OVERLAPPING HEADER) */}
      <div className="px-5 -mt-10 relative z-20 mb-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="flex flex-col items-center flex-1 border-r border-slate-100">
            <span className="text-2xl font-black text-amber-500">{pendingCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_leave_queue") || "Menunggu"}
            </span>
          </div>
          <div className="flex flex-col items-center flex-1 border-r border-slate-100">
            <span className="text-2xl font-black text-emerald-500">{approvedCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_leave_approved") || "Disetujui"}
            </span>
          </div>
          <div className="flex flex-col items-center flex-1">
            <span className="text-2xl font-black text-rose-500">{rejectedCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
              {t("coach_leave_rejected") || "Ditolak"}
            </span>
          </div>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="px-5 mb-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              viewScope === "pegawai"
                ? "Cari jenis cuti atau alasan permohonan..."
                : "Cari nama siswa, kelompok usia, atau alasan..."
            }
            className="w-full pl-10 pr-8 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium text-slate-700 placeholder-slate-400 shadow-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* TABS & FILTER */}
      <div className="px-5 mb-4">
        <div className="bg-slate-200/60 p-1.5 rounded-2xl flex items-center justify-between">
          {(["semua", "pending", "disetujui", "ditolak"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-xl text-[11px] font-bold transition-all duration-200 cursor-pointer capitalize ${
                activeTab === tab
                  ? "bg-white text-blue-700 shadow-sm border border-slate-100"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t(
                `leave_tab_${
                  tab === "semua"
                    ? "all"
                    : tab === "disetujui"
                    ? "approved"
                    : tab === "ditolak"
                    ? "rejected"
                    : tab
                }`
              )}
            </button>
          ))}
        </div>
      </div>

      {/* LIST OF REQUESTS */}
      <div className="px-5 space-y-4">
        {isLoading ? (
          <div className="space-y-3 py-6 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
            <p className="text-xs font-medium">
              {viewScope === "pegawai"
                ? "Memuat riwayat cuti pegawai..."
                : "Memuat pengajuan izin siswa..."}
            </p>
          </div>
        ) : filteredRequests.length > 0 ? (
          filteredRequests.map((req) => {
            const isPending = req.status === "pending";
            const isApproved = req.status === "disetujui";
            const isRejected = req.status === "ditolak";
            const isBusy = processingId === req.id;



            return (
              <div
                key={req.id}
                onClick={() => {
                  if (viewScope === "siswa") {
                    setSelectedLeaveId(req.id);
                  } else {
                    setSelectedEmployeeLeaveId(req.id);
                  }
                }}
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
                {viewScope === "siswa" ? (
                  isPending ? (
                    <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLeaveId(req.id);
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
                          handleApprove(req.id, req.name);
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
                          handleReject(req.id, req.name);
                        }}
                        className="w-10 h-10 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 rounded-xl flex items-center justify-center text-rose-600 transition-all shrink-0 cursor-pointer active:scale-[0.98] disabled:opacity-50"
                        title={t("coach_leave_reject") || "Tolak Izin"}
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLeaveId(req.id);
                        }}
                        className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat Detail</span>
                      </button>
                    </div>
                  )
                ) : (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-500 flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isPending ? "bg-amber-400" : isApproved ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />
                      {isPending
                        ? "Menunggu"
                        : isApproved
                        ? "Disetujui"
                        : "Ditolak"}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEmployeeLeaveId(req.id);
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
          })
        ) : (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-xs">
            <Filter className="w-10 h-10 text-slate-300 mb-3" />
            <h4 className="text-[13px] font-bold text-slate-600">
              {viewScope === "pegawai" ? "Belum Ada Permohonan Cuti" : t("coach_leave_empty_title") || "Tidak Ada Pengajuan"}
            </h4>
            <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
              {viewScope === "pegawai"
                ? "Anda belum memiliki riwayat pengajuan cuti atau izin kerja."
                : `${t("coach_leave_empty_desc") || "Belum ada pengajuan izin dalam kategori"} "${activeTab}"`}
            </p>
            {viewScope === "pegawai" && (
              <button
                type="button"
                onClick={() => setIsCreateLeaveOpen(true)}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Ajukan Cuti Sekarang</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* DETAIL MODAL (UNTUK PELATIH MENINJAU IZIN SISWA) */}
      {selectedLeaveId && (
        <StudentLeaveDetailModal
          leaveId={selectedLeaveId}
          onClose={() => setSelectedLeaveId(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          isBusy={Boolean(processingId)}
        />
      )}

      {/* DETAIL MODAL (DETAIL CUTI PEGAWAI DARI GET /pwa/employee/leaves/:id) */}
      {selectedEmployeeLeaveId && (
        <EmployeeLeaveDetailModal
          leaveId={selectedEmployeeLeaveId}
          initialData={employeeRequests.find((r) => r.id === selectedEmployeeLeaveId)}
          onClose={() => setSelectedEmployeeLeaveId(null)}
          onCanceled={() => refetchEmpLeaves()}
        />
      )}

      {/* MODAL PENGAJUAN CUTI PEGAWAI */}
      <CreateEmployeeLeaveModal
        isOpen={isCreateLeaveOpen}
        onClose={() => setIsCreateLeaveOpen(false)}
        onSuccess={() => refetchEmpLeaves()}
      />
    </div>
  );
}
