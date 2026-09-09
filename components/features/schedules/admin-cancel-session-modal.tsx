"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { X, AlertTriangle, XCircle } from "lucide-react";
import { employeeService } from "@/lib/api/employee/employee.service";
import type { TrainingSession } from "@/app/pelatih/jadwal/page";

interface AdminCancelSessionModalProps {
  session: TrainingSession | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (cancelledSessionId: string) => void;
}

export function AdminCancelSessionModal({
  session,
  isOpen,
  onClose,
  onSuccess,
}: AdminCancelSessionModalProps) {
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen || !session) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("Alasan pembatalan wajib diisi");
      return;
    }

    setIsLoading(true);
    try {
      await employeeService.cancelSession(session.id, reason.trim());
      toast.success("Sesi latihan berhasil dibatalkan!");
      onSuccess(session.id);
      onClose();
    } catch (err: any) {
      toast.error("Gagal membatalkan sesi", {
        description: err?.message || "Terjadi kesalahan saat membatalkan sesi",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-sm my-auto bg-white rounded-3xl p-5 shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Batalkan Sesi Latihan</h3>
              <p className="text-[10px] text-slate-400">Khusus Administrator SSB</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current Info */}
        <div className="bg-rose-50/60 border border-rose-100 rounded-2xl p-3 my-3 text-xs space-y-1">
          <div className="flex items-center justify-between font-bold text-slate-800">
            <span>{session.ku}</span>
            <span className="text-slate-500 font-normal">{session.time}</span>
          </div>
          <div className="text-[11px] text-slate-600">
            {session.dayName}, {session.fullDate} &bull; {session.location}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Alasan Pembatalan</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Hujan badai petir / Lapangan sedang tidak dapat digunakan..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500 resize-none"
            />
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Status sesi ini akan ditandai sebagai <strong>Dibatalkan</strong> dan akan tertera pada jadwal siswa.
          </p>

          {/* Buttons */}
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer"
            >
              Kembali
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              <XCircle className="w-4 h-4" />
              <span>{isLoading ? "Memproses..." : "Ya, Batalkan"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
