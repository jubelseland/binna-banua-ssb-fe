"use client";

import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { X, CalendarClock, Clock, Calendar, AlertCircle } from "lucide-react";
import { employeeService } from "@/lib/api/employee/employee.service";
import type { TrainingSession } from "@/app/pelatih/jadwal/page";

interface AdminRescheduleModalProps {
  session: TrainingSession | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedSessionId: string, newDate: string, newTime: string) => void;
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

  const handleSubmit = async (e: React.FormEvent) => {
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
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-md my-auto bg-white rounded-3xl p-5 shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Reschedule Sesi</h3>
              <p className="text-[10px] text-slate-400">Atur ulang waktu pelaksanaan latihan</p>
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
        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 my-3 text-xs space-y-1">
          <div className="flex items-center justify-between font-bold text-slate-800">
            <span>{session.ku}</span>
            <span className="text-slate-500 font-normal">{session.time}</span>
          </div>
          <div className="text-[11px] text-slate-500">
            {session.dayName}, {session.fullDate} &bull; {session.location}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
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

          {/* Buttons */}
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-60"
            >
              {isLoading ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
