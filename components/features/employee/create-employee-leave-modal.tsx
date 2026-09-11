"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import {
  X,
  Calendar,
  FileText,
  UploadCloud,
  Loader2,
  Briefcase,
  AlertCircle,
  Paperclip,
} from "lucide-react";
import { useCreateEmployeeLeave } from "@/lib/api/employee/use-employee";

interface CreateEmployeeLeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const LEAVE_TYPES = [
  { value: "Cuti Tahunan", label: "Cuti Tahunan" },
  { value: "Izin Sakit", label: "Izin Sakit (Surat Dokter)" },
  { value: "Izin Keperluan Pribadi", label: "Izin Keperluan Pribadi" },
  { value: "Cuti Melahirkan / Keluarga", label: "Cuti Melahirkan / Keluarga" },
  { value: "Lainnya", label: "Lainnya" },
];

export function CreateEmployeeLeaveModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateEmployeeLeaveModalProps) {
  const [leaveType, setLeaveType] = useState("Cuti Tahunan");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  const createLeaveMutation = useCreateEmployeeLeave();

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (selected.size > 5 * 1024 * 1024) {
        toast.error("Ukuran file maksimal 5 MB");
        return;
      }
      setFile(selected);
      if (selected.type.startsWith("image/")) {
        setFilePreview(URL.createObjectURL(selected));
      } else {
        setFilePreview(null);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!startDate || !endDate) {
      toast.error("Pilih tanggal mulai dan tanggal selesai cuti");
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      toast.error("Tanggal mulai tidak boleh melebihi tanggal selesai");
      return;
    }

    if (!reason.trim()) {
      toast.error("Tuliskan alasan atau keterangan permohonan cuti");
      return;
    }

    const toastId = toast.loading("Mengirim pengajuan cuti...");

    try {
      // Siapkan FormData jika ada lampiran file
      if (file) {
        const formData = new FormData();
        formData.append("leave_type", leaveType);
        formData.append("type", leaveType);
        formData.append("start_date", startDate);
        formData.append("end_date", endDate);
        formData.append("reason", reason.trim());
        formData.append("notes", reason.trim());
        formData.append("attachment", file);
        formData.append("file", file);

        await createLeaveMutation.mutateAsync(formData);
      } else {
        const jsonPayload = {
          leave_type: leaveType,
          type: leaveType,
          start_date: startDate,
          end_date: endDate,
          reason: reason.trim(),
          notes: reason.trim(),
        };

        await createLeaveMutation.mutateAsync(jsonPayload);
      }

      toast.success("Pengajuan Cuti Berhasil Dikirim!", {
        id: toastId,
        description: "Permohonan cuti Anda akan ditinjau oleh pihak manajemen.",
        duration: 4000,
      });

      // Reset form
      setStartDate("");
      setEndDate("");
      setReason("");
      setFile(null);
      setFilePreview(null);

      onSuccess?.();
      onClose();
    } catch (err: any) {
      const msg = err?.message || "Gagal mengirim pengajuan cuti. Silakan coba lagi.";
      toast.error("Gagal Mengirim Cuti", {
        id: toastId,
        description: msg,
        duration: 5000,
      });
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
                  Ajukan Cuti / Izin Pegawai
                </h2>
                <p className="text-xs text-slate-400 font-medium">
                  Formulir permohonan izin atau cuti kerja Anda
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="overflow-y-auto px-5 py-4 space-y-3.5 flex-1">
              {/* Jenis Permohonan */}
              <div>
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-sky-500" />
                  <span>Jenis Permohonan</span>
                  <span className="text-red-500">*</span>
                </label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden cursor-pointer"
                >
                  {LEAVE_TYPES.map((lt) => (
                    <option key={lt.value} value={lt.value}>
                      {lt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tanggal Mulai & Hingga */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-500" />
                    <span>Mulai Dari</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-500" />
                    <span>Hingga</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                    required
                  />
                </div>
              </div>

              {/* Alasan / Keterangan */}
              <div>
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-500" />
                  <span>Alasan / Keterangan</span>
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Contoh: Mengambil cuti tahunan untuk keperluan keluarga..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden resize-none"
                  required
                />
              </div>

              {/* Dokumen Lampiran */}
              <div>
                <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span className="flex items-center space-x-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Dokumen Pendukung</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    (opsional, maks. 5MB)
                  </span>
                </label>
                <div className="border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-2xl p-4 text-center transition-colors bg-slate-50/60 relative">
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <UploadCloud className="w-6 h-6 text-sky-500" />
                    <span className="text-xs font-bold text-slate-700">
                      {file ? file.name : "Klik untuk memilih file dokumen"}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Format JPG, PNG, atau PDF (maks. 5MB)
                    </span>
                  </div>
                </div>

                {filePreview && (
                  <div className="mt-2.5 relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shadow-2xs">
                    <img src={filePreview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setFilePreview(null);
                      }}
                      className="absolute top-1 right-1 w-5 h-5 bg-rose-600 text-white rounded-full flex items-center justify-center text-[10px] font-bold shadow-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Action Buttons */}
            <div className="p-4 sm:p-5 pb-6 sm:pb-5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end space-x-3 shrink-0">
              <button
                type="button"
                disabled={createLeaveMutation.isPending}
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={createLeaveMutation.isPending}
                className="bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 active:scale-[0.98] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-sky-500/20 transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {createLeaveMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengirim...</span>
                  </>
                ) : (
                  <>
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Kirim Permohonan</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
