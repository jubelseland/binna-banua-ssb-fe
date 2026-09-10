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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 text-white px-5 py-4 flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center space-x-2.5 relative z-10">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center border border-white/20">
              <Briefcase className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold tracking-tight">Ajukan Cuti / Izin Pegawai</h3>
              <p className="text-[10px] text-blue-100 font-medium">Formulir Permohonan Cuti Staf</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* FORM BODY */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1 space-y-4 text-slate-700">
          {/* TIPE CUTI */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Jenis Permohonan <span className="text-rose-500">*</span>
            </label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white transition-all cursor-pointer"
            >
              {LEAVE_TYPES.map((lt) => (
                <option key={lt.value} value={lt.value}>
                  {lt.label}
                </option>
              ))}
            </select>
          </div>

          {/* DATE RANGE */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Mulai Dari <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Hingga <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
                  required
                />
              </div>
            </div>
          </div>

          {/* ALASAN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Alasan / Keterangan <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Mengambil cuti tahunan untuk keperluan keluarga..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all resize-none"
              required
            />
          </div>

          {/* DOKUMEN LAMPIRAN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Dokumen Pendukung <span className="text-[10px] text-slate-400 font-normal lowercase">(opsional, cth: surat dokter/PDF/Foto)</span>
            </label>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center hover:border-blue-400 transition-colors bg-slate-50/50 relative">
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex flex-col items-center justify-center space-y-1">
                <UploadCloud className="w-7 h-7 text-blue-500" />
                <span className="text-xs font-bold text-slate-700">
                  {file ? file.name : "Klik untuk memilih file dokumen"}
                </span>
                <span className="text-[10px] text-slate-400">
                  Format gambar JPG, PNG, atau PDF (maks. 5MB)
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

          {/* FOOTER ACTIONS */}
          <div className="pt-3 border-t border-slate-100 flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={createLeaveMutation.isPending}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-700 hover:to-sky-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 active:scale-95 transition-all flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-60"
            >
              {createLeaveMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <span>Kirim Permohonan</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
