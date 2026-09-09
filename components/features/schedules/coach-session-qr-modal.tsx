"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import {
  X,
  CheckCircle2,
  Copy,
  Check,
  Users,
  Clock,
  MapPin,
  Sparkles,
} from "lucide-react";
import type { TrainingSession } from "@/app/pelatih/jadwal/page";

interface CoachSessionQrModalProps {
  session: TrainingSession | null;
  isOpen: boolean;
  onClose: () => void;
  onCompleteSession: (session: TrainingSession) => void;
}

export function CoachSessionQrModal({
  session,
  isOpen,
  onClose,
  onCompleteSession,
}: CoachSessionQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Generate QR Code ketika modal dibuka atau session berganti
  useEffect(() => {
    if (!isOpen || !session) {
      setQrDataUrl(null);
      return;
    }

    let isMounted = true;
    setIsGenerating(true);

    // Payload QR standar: JSON string yang memuat token dan session_id
    const payload = JSON.stringify({
      qr_token: session.id,
      session_id: session.id,
      batch: session.ku,
      date: session.sessionDate,
    });

    QRCode.toDataURL(payload, {
      width: 280,
      margin: 1.5,
      color: {
        dark: "#0f172a", // slate-900
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (isMounted) {
          setQrDataUrl(url);
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.error("Gagal generate QR:", err);
        if (isMounted) {
          setIsGenerating(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, session]);

  if (!isOpen || !session) return null;

  const handleCopyCode = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(session.id);
      setCopied(true);
      toast.success("Kode sesi berhasil disalin!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-[340px] sm:max-w-[360px] my-auto bg-white rounded-3xl p-5 shadow-2xl border border-slate-100 text-center overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        
        {/* TOP BAR: Badge & Tombol Tutup */}
        <div className="flex items-center justify-between mb-2">
          <div className="inline-flex items-center space-x-1.5 bg-amber-50 text-amber-700 border border-amber-200/90 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>Sesi Sedang Berlangsung</span>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* SCROLLABLE BODY AREA */}
        <div className="overflow-y-auto px-0.5 space-y-2.5">
          {/* Header Title */}
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight leading-tight">
              QR Code Presensi Latihan
            </h3>
            <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
              Tunjukkan QR Code ini kepada siswa untuk memindai presensi kehadiran.
            </p>
          </div>

          {/* Info Sesi Ringkas */}
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-2.5 text-left text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center text-slate-700 font-bold gap-1">
                <Users className="w-3.5 h-3.5 text-sky-500" />
                {session.ku}
              </span>
              <span className="inline-flex items-center text-slate-500 font-medium gap-1 text-[11px]">
                <Clock className="w-3 h-3 text-slate-400" />
                {session.time}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {session.dayName}, {session.fullDate} &bull; {session.location}
            </div>
          </div>

          {/* Kotak QR Code */}
          <div className="flex justify-center py-1">
            <div className="p-2.5 bg-white rounded-2xl border-2 border-slate-200/90 shadow-sm inline-block">
              {isGenerating ? (
                <div className="w-44 h-44 sm:w-48 sm:h-48 flex flex-col items-center justify-center gap-2 bg-slate-50 rounded-xl">
                  <div className="w-7 h-7 border-3 border-sky-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-[11px] text-slate-500 font-medium">Menyiapkan QR...</span>
                </div>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR Code Presensi Sesi"
                  className="w-44 h-44 sm:w-48 sm:h-48 rounded-xl object-contain block select-none"
                />
              ) : (
                <div className="w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center bg-slate-50 rounded-xl text-slate-400 text-xs">
                  QR Code tidak tersedia
                </div>
              )}
            </div>
          </div>

          {/* Kode Manual Token */}
          <div className="flex items-center justify-between bg-slate-100/90 border border-slate-200/70 rounded-xl px-3 py-1.5 text-xs">
            <div className="text-left">
              <span className="text-[9px] text-slate-400 font-semibold block uppercase tracking-wider">
                Kode Sesi (Manual)
              </span>
              <span className="font-mono font-bold text-slate-800 text-[11px] truncate max-w-[170px] block">
                {session.id}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-600 hover:text-sky-700 bg-white hover:bg-sky-50 px-2.5 py-1 rounded-lg border border-slate-200 transition-all cursor-pointer active:scale-95 shadow-2xs"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? "Tersalin" : "Salin"}</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="space-y-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onCompleteSession(session);
                onClose();
              }}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm active:scale-98 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Selesaikan Sesi Latihan</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 px-4 bg-transparent hover:bg-slate-100 text-slate-600 hover:text-slate-800 font-medium text-xs rounded-xl transition-colors cursor-pointer"
            >
              Tutup & Kembali ke Jadwal
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
