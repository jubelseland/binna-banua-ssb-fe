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
  Download,
} from "lucide-react";
import type { TrainingSession } from "@/app/pelatih/jadwal/page";
import { schedulesService } from "@/lib/api/schedules/schedules.service";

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

  // Ambil QR Code resmi dari backend (/attendance/qr) atau generate fallback
  useEffect(() => {
    if (!isOpen || !session) {
      setQrDataUrl(null);
      return;
    }

    let isMounted = true;
    setIsGenerating(true);

    const fallbackGenerate = () => {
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
          dark: "#0f172a",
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
          console.error("Gagal generate QR fallback:", err);
          if (isMounted) {
            setIsGenerating(false);
          }
        });
    };

    // Panggil endpoint resmi GET /api/v1/pwa/coach/sessions/:id/attendance/qr
    schedulesService
      .getAttendanceQr(session.id)
      .then((res: any) => {
        const qrImg = res?.data?.qr_image || res?.qr_image;
        if (qrImg && isMounted) {
          setQrDataUrl(qrImg);
          setIsGenerating(false);
          return;
        }
        fallbackGenerate();
      })
      .catch(() => {
        fallbackGenerate();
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

  const handleDownloadQr = () => {
    if (!qrDataUrl) {
      toast.error("QR Code belum siap untuk diunduh.");
      return;
    }
    const cleanKu = (session.ku || "skuad").replace(/[^a-zA-Z0-9]/g, "-");
    const cleanDate = (session.sessionDate || "sesi").replace(/[^a-zA-Z0-9]/g, "-");
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `QR-Presensi-${cleanKu}-${cleanDate}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Gambar QR Code berhasil diunduh!");
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Sheet Container: match max-w-md mobile view */}
      <div className="relative w-full max-w-md mx-auto h-full flex flex-col justify-end pointer-events-none z-10">
        <div
          className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.25)] border-t border-slate-100 max-h-[90vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Sheet Header */}
          <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <Users className="w-5 h-5 text-sky-600" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                    QR Code Presensi
                  </h2>
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                    <span>Sesi Aktif</span>
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  Tunjukkan ke siswa untuk memindai presensi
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

          {/* Scrollable Sheet Body */}
          <div className="overflow-y-auto px-5 py-4 space-y-3.5 flex-1">
            {/* Info Sesi Ringkas */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 text-left text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center text-slate-900 font-black text-sm gap-1.5">
                  <Users className="w-4 h-4 text-sky-600" />
                  {session.ku}
                </span>
                <span className="inline-flex items-center text-slate-600 font-semibold gap-1 bg-white px-2 py-0.5 rounded-lg border border-slate-200 text-[11px]">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {session.time}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center space-x-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{session.dayName}, {session.fullDate} &bull; {session.location}</span>
              </div>
            </div>

            {/* Kotak QR Code */}
            <div className="flex flex-col items-center justify-center py-1">
              <div className="p-3 bg-white rounded-3xl border-2 border-slate-200 shadow-sm inline-block">
                {isGenerating ? (
                  <div className="w-52 h-52 flex flex-col items-center justify-center gap-2 bg-slate-50 rounded-2xl">
                    <div className="w-8 h-8 border-3 border-sky-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-slate-500 font-medium">Menyiapkan QR...</span>
                  </div>
                ) : qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Code Presensi Sesi"
                    className="w-52 h-52 rounded-2xl object-contain block select-none mx-auto"
                  />
                ) : (
                  <div className="w-52 h-52 flex items-center justify-center bg-slate-50 rounded-2xl text-slate-400 text-xs">
                    QR Code tidak tersedia
                  </div>
                )}
              </div>
              <span className="text-[11px] text-slate-400 font-medium mt-2">
                Arahkan kamera siswa dari menu Presensi Scan QR
              </span>

              {/* Tombol Unduh QR Code */}
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl || isGenerating}
                className="mt-2.5 inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100/90 text-sky-700 border border-sky-200/90 text-xs font-bold transition-all active:scale-95 shadow-2xs cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                title="Unduh file gambar QR Code (.png)"
              >
                <Download className="w-3.5 h-3.5 text-sky-600" />
                <span>Unduh Gambar QR</span>
              </button>
            </div>

            {/* Kode Sesi Manual */}
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-2xl px-3.5 py-2.5 text-xs">
              <div className="text-left min-w-0 pr-2">
                <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider">
                  Kode Sesi Presensi (Manual)
                </span>
                <span className="font-mono font-bold text-slate-800 text-xs truncate block">
                  {session.id}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-white hover:bg-sky-50 px-3 py-1.5 rounded-xl border border-slate-200 transition-all cursor-pointer active:scale-95 shadow-2xs shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Tersalin" : "Salin"}</span>
              </button>
            </div>
          </div>

          {/* Sheet Footer (Flush to Bottom) */}
          <div className="p-4 border-t border-slate-100 bg-white flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onCompleteSession(session);
                onClose();
              }}
              className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm active:scale-98 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Selesaikan Sesi Latihan</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
