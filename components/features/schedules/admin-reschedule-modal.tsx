"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { X, CalendarClock, Clock, Calendar } from "lucide-react";
import { employeeService } from "@/lib/api/employee/employee.service";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import type { TrainingSession } from "@/app/pelatih/jadwal/_utils";

interface AdminRescheduleModalProps {
  session: TrainingSession | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedSessionId: string, newDate: string, newTime: string) => void;
  onCancelSuccess?: (cancelledSessionId: string) => void;
}

export function AdminRescheduleModal({
  session,
  isOpen,
  onClose,
  onSuccess,
}: AdminRescheduleModalProps) {
  const [newDate, setNewDate] = useState("");
  const [startTime, setStartTime] = useState("16:00");
  const [endTime, setEndTime] = useState("18:00");
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (session) {
      setNewDate(session.sessionDate);
      if (session.time && session.time.includes("-")) {
        const parts = session.time.replace("WIB", "").trim().split("-");
        if (parts[0]) setStartTime(parts[0].trim());
        if (parts[1]) setEndTime(parts[1].trim());
      }
      setReason("");
    }
  }, [session]);

  if (!isOpen || !session) return null;

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate) {
      toast.error("Pilih tanggal baru");
      return;
    }
    if (!startTime || !endTime) {
      toast.error("Waktu mulai dan selesai wajib diisi");
      return;
    }

    setIsLoading(true);
    try {
      await employeeService.rescheduleSession(session.id, {
        date: newDate,
        start_time: startTime,
        end_time: endTime,
        reason: reason || "Penyesuaian jadwal operasional SSB",
      });
      toast.success("Jadwal sesi berhasil di-reschedule!");
      onSuccess(session.id, newDate, `${startTime} - ${endTime} WIB`);
      onClose();
    } catch (err: any) {
      toast.error("Gagal reschedule sesi", {
        description: err?.message || "Terjadi kesalahan saat menyimpan perubahan",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex justify-center pointer-events-auto select-none">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* PWA Shell Container: bottom sheet drawer seperti edit profil */}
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
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0 shadow-xs">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                  Reschedule Sesi
                </h2>
                <p className="text-xs text-slate-400 font-medium">
                  Atur ulang waktu pelaksanaan latihan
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

          {/* Info Card Sesi */}
          <div className="px-5 pt-3 shrink-0">
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs space-y-1">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="text-slate-900 font-extrabold">{getLocalizedText(session.ku)}</span>
                <span className="text-slate-600 font-semibold">{session.time}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                {session.dayName}, {session.fullDate} &bull; {getLocalizedText(session.location)}
              </div>
            </div>
          </div>

          {/* Form Reschedule */}
          <form onSubmit={handleRescheduleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="overflow-y-auto px-5 py-3.5 space-y-3.5 flex-1 text-xs">
                {/* Tanggal Baru */}
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tanggal Baru</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Calendar className="w-3.5 h-3.5" />
                    </div>
                    <input
                      type="date"
                      required
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                {/* Jam Mulai & Selesai Baru */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Jam Mulai Baru</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <input
                        type="time"
                        required
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Jam Selesai Baru</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <input
                        type="time"
                        required
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Alasan Reschedule */}
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Alasan Reschedule</label>
                  <textarea
                    rows={2}
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Kondisi cuaca hujan lebat / perbaikan lapangan..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 resize-none"
                  />
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="p-4 border-t border-slate-100 bg-white flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-60 text-xs"
                >
                  {isLoading ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
        </div>
      </div>
    </div>
  );
}
