"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Flashlight,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Keyboard,
  X,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useScanAttendanceQr } from "@/lib/api/students/use-students";

export default function StudentQrScannerPage() {
  const router = useRouter();
  const scanMutation = useScanAttendanceQr();

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [scanResult, setScanResult] = useState<{
    success: boolean;
    message: string;
    data?: any;
  } | null>(null);

  // Manual input modal
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualToken, setManualToken] = useState("");

  // Torch / Flashlight state
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);

  // Html5Qrcode instance reference
  const scannerRef = useRef<any>(null);
  const isScanningRef = useRef(false);
  const qrRegionId = "student-qr-reader";

  const handleProcessQr = async (rawCode: string) => {
    if (!rawCode || isScanningRef.current === false) return;
    isScanningRef.current = false;

    // Trigger haptic feedback if supported
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }

    // Stop camera feed temporarily
    if (scannerRef.current) {
      try {
        await scannerRef.current.pause(true);
      } catch (e) {
        // ignore pause error
      }
    }

    // Try to extract token if QR is a JSON, URL, or raw string
    let token = rawCode.trim();

    // 1. If encoded as JSON string (e.g. {"qr_token": "..."})
    try {
      if (token.startsWith("{") && token.endsWith("}")) {
        const parsed = JSON.parse(token);
        token = parsed.qr_token || parsed.token || parsed.code || token;
      }
    } catch {
      // ignore json parse error
    }

    // 2. If encoded as a URL (e.g. https://.../scan?qr_token=... or /scan/TOKEN)
    try {
      if (token.startsWith("http://") || token.startsWith("https://")) {
        const url = new URL(token);
        const queryToken =
          url.searchParams.get("qr_token") ||
          url.searchParams.get("token") ||
          url.searchParams.get("code");
        if (queryToken) {
          token = queryToken;
        } else {
          const segments = url.pathname.split("/").filter(Boolean);
          if (segments.length > 0) {
            token = segments[segments.length - 1];
          }
        }
      }
    } catch {
      // not a url, keep raw
    }

    scanMutation.mutate(token, {
      onSuccess: (res: any) => {
        const message = res?.message || "Presensi kehadiran berhasil dicatat!";
        setScanResult({
          success: true,
          message,
          data: res?.data,
        });
        toast.success("Berhasil!", { description: message });
      },
      onError: (err: any) => {
        const message =
          err?.response?.data?.message ||
          err?.message ||
          "QR code tidak valid atau sesi latihan belum dimulai.";
        setScanResult({
          success: false,
          message,
        });
        toast.error("Gagal Mencatat Presensi", { description: message });
      },
    });
  };

  const restartScanner = async () => {
    setScanResult(null);
    if (scannerRef.current) {
      try {
        await scannerRef.current.resume();
        isScanningRef.current = true;
      } catch {
        // If resume fails, reinitialize
        initScanner();
      }
    } else {
      initScanner();
    }
  };

  const initScanner = async () => {
    setIsInitializing(true);
    setCameraError(null);

    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
        "html5-qrcode"
      );

      // Clean up previous instance if any
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
          await scannerRef.current.clear();
        } catch {
          // ignore cleanup errors
        }
      }

      const html5QrCode = new Html5Qrcode(qrRegionId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
      });
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 20,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
            const edge = Math.floor(minEdge * 0.75);
            return {
              width: Math.max(edge, 220),
              height: Math.max(edge, 220),
            };
          },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          handleProcessQr(decodedText);
        },
        () => {
          // ignore scan frame errors
        }
      );

      isScanningRef.current = true;
      setIsInitializing(false);

      // Check torch capabilities
      try {
        const track = (html5QrCode as any).getRunningTrackCameraCapabilities?.();
        if (track && track.torchFeature && track.torchFeature().isSupported()) {
          setHasTorch(true);
        }
      } catch {
        // torch check optional
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setIsInitializing(false);
      setCameraError(
        "Tidak dapat mengakses kamera. Pastikan izin kamera telah diberikan di browser."
      );
    }
  };

  useEffect(() => {
    initScanner();

    return () => {
      isScanningRef.current = false;
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().then(() => {
              scannerRef.current?.clear();
            });
          } else {
            scannerRef.current.clear();
          }
        } catch {
          // ignore unmount errors
        }
      }
    };
  }, []);

  const toggleTorch = async () => {
    if (!scannerRef.current) return;
    try {
      const nextState = !isTorchOn;
      await scannerRef.current.applyVideoConstraints({
        advanced: [{ torch: nextState }],
      });
      setIsTorchOn(nextState);
    } catch {
      toast.error("Lampu kilat tidak didukung pada perangkat ini");
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim()) {
      toast.error("Masukkan kode token presensi");
      return;
    }
    setShowManualModal(false);
    isScanningRef.current = true;
    handleProcessQr(manualToken.trim());
  };

  return (
    <div className="flex flex-col w-full h-screen bg-slate-950 text-white overflow-hidden relative font-sans select-none">
      {/* SCANNER OVERLAY / HEADER */}
      <div className="absolute top-0 inset-x-0 p-5 z-20 flex justify-between items-center bg-gradient-to-b from-black/80 via-black/40 to-transparent pt-8">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 active:scale-95 flex items-center justify-center text-white transition-all cursor-pointer border border-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center">
          <span className="font-bold text-sm tracking-wide text-white drop-shadow">
            Scan QR Presensi
          </span>
          <span className="text-[11px] text-sky-300 font-medium">
            SSB Binna Banua
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {hasTorch && (
            <button
              onClick={toggleTorch}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer border ${
                isTorchOn
                  ? "bg-amber-400 text-slate-900 border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.5)]"
                  : "bg-black/40 backdrop-blur-md text-white border-white/10"
              }`}
            >
              <Flashlight className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setShowManualModal(true)}
            title="Input Manual"
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 active:scale-95 flex items-center justify-center text-white transition-all cursor-pointer border border-white/10"
          >
            <Keyboard className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* CAMERA VIEWFINDER CONTAINER */}
      <div className="absolute inset-0 z-0 bg-slate-950 flex items-center justify-center overflow-hidden">
        {/* DOM element where html5-qrcode mounts */}
        <div
          id={qrRegionId}
          className="w-full h-full object-cover [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
        />

        {/* LOADING INDICATOR */}
        {isInitializing && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <Loader2 className="w-10 h-10 text-sky-400 animate-spin mb-3" />
            <p className="text-sm font-medium text-slate-300">
              Membuka kamera...
            </p>
          </div>
        )}

        {/* ERROR STATE */}
        {cameraError && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950 p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-4">
              <CameraOff className="w-8 h-8 text-rose-400" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">
              Kamera Tidak Dapat Dibuka
            </h3>
            <p className="text-xs text-slate-400 max-w-xs mb-6 leading-relaxed">
              {cameraError}
            </p>
            <div className="flex flex-col w-full max-w-xs space-y-3">
              <button
                onClick={initScanner}
                className="w-full py-3 bg-sky-500 hover:bg-sky-600 rounded-xl text-white font-bold text-sm flex items-center justify-center space-x-2 transition-all cursor-pointer active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Coba Lagi</span>
              </button>
              <button
                onClick={() => setShowManualModal(true)}
                className="w-full py-3 bg-white/10 hover:bg-white/15 rounded-xl text-white font-semibold text-sm flex items-center justify-center space-x-2 transition-all cursor-pointer"
              >
                <Keyboard className="w-4 h-4" />
                <span>Input Kode Presensi Manual</span>
              </button>
            </div>
          </div>
        )}

        {/* TARGET VIEWFINDER RETICLE OVERLAY */}
        {!cameraError && !isInitializing && !scanResult && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            {/* Viewfinder Target Frame */}
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-3xl border-2 border-white/20 shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] overflow-hidden">
              {/* Four Glowing Corners */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-sky-400 rounded-tl-2xl" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-sky-400 rounded-tr-2xl" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-sky-400 rounded-bl-2xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-sky-400 rounded-br-2xl" />

              {/* Animated Laser Scanning Beam */}
              <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_12px_#38bdf8] animate-[scan_2s_ease-in-out_infinite]" />
            </div>

            {/* Instruction text below the viewfinder */}
            <div className="mt-8 px-6 text-center max-w-xs">
              <p className="text-xs text-white/90 font-medium leading-relaxed drop-shadow-md bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                Arahkan kamera ke QR Code yang ditampilkan oleh pelatih
              </p>
            </div>
          </div>
        )}
      </div>

      {/* SCANNING / PROCESSING LOADING STATE */}
      {scanMutation.isPending && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/75 backdrop-blur-md">
          <div className="w-16 h-16 rounded-2xl bg-sky-500/20 border border-sky-500/30 flex items-center justify-center mb-4">
            <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">
            Memverifikasi Presensi...
          </h3>
          <p className="text-xs text-slate-300">
            Sedang mencatat kehadiran Anda ke sistem
          </p>
        </div>
      )}

      {/* RESULT MODAL OVERLAY (SUCCESS / ERROR) */}
      {scanResult && !scanMutation.isPending && (
        <div className="absolute inset-0 z-40 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center shadow-2xl space-y-4">
            {scanResult.success ? (
              <>
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-2 animate-in zoom-in-50 duration-300">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  Presensi Berhasil!
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed px-2">
                  {scanResult.message}
                </p>

                {scanResult.data?.session?.name && (
                  <div className="bg-slate-800/80 rounded-2xl p-3 border border-slate-700/50 text-left">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">
                      Sesi Latihan
                    </span>
                    <span className="text-sm font-bold text-white block mt-0.5">
                      {scanResult.data.session.name}
                    </span>
                  </div>
                )}

                <div className="pt-2 flex flex-col space-y-2">
                  <button
                    onClick={() => router.push("/siswa/jadwal")}
                    className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 rounded-xl text-white font-bold text-sm shadow-[0_4px_15px_rgba(16,185,129,0.3)] active:scale-95 transition-all cursor-pointer"
                  >
                    Lihat Jadwal Saya
                  </button>
                  <button
                    onClick={() => router.push("/siswa/dashboard")}
                    className="w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 font-semibold text-xs active:scale-95 transition-all cursor-pointer"
                  >
                    Kembali ke Beranda
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto mb-2">
                  <AlertCircle className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  Presensi Gagal
                </h3>
                <p className="text-xs text-rose-200/90 leading-relaxed px-2">
                  {scanResult.message}
                </p>

                <div className="pt-2 flex flex-col space-y-2">
                  <button
                    onClick={restartScanner}
                    className="w-full py-3.5 bg-sky-500 hover:bg-sky-600 rounded-xl text-white font-bold text-sm shadow-[0_4px_15px_rgba(2,132,199,0.3)] active:scale-95 transition-all cursor-pointer flex items-center justify-center space-x-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Pindai Ulang</span>
                  </button>
                  <button
                    onClick={() => {
                      setScanResult(null);
                      setShowManualModal(true);
                    }}
                    className="w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 font-semibold text-xs active:scale-95 transition-all cursor-pointer"
                  >
                    Input Kode Manual
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* MANUAL TOKEN INPUT MODAL */}
      {showManualModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-5 animate-in fade-in duration-150">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-base font-bold text-white flex items-center space-x-2">
                <Keyboard className="w-4 h-4 text-sky-400" />
                <span>Input Kode Presensi</span>
              </h4>
              <button
                onClick={() => setShowManualModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Jika kamera Anda bermasalah, tanyakan kode token sesi latihan kepada pelatih dan masukkan di bawah:
            </p>

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">
                  Kode Token Presensi
                </label>
                <input
                  type="text"
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  placeholder="Contoh: SESI-2026-XYZ123"
                  className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-mono uppercase"
                  autoFocus
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={scanMutation.isPending || !manualToken.trim()}
                  className="flex-1 py-3 bg-sky-500 hover:bg-sky-600 disabled:opacity-50 rounded-xl text-white text-xs font-bold shadow-[0_4px_15px_rgba(2,132,199,0.3)] cursor-pointer"
                >
                  {scanMutation.isPending ? "Memproses..." : "Kirim"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCAN LASER KEYFRAME INLINE STYLE */}
      <style jsx global>{`
        @keyframes scan {
          0% {
            top: 0%;
            opacity: 0.8;
          }
          50% {
            top: 96%;
            opacity: 1;
          }
          100% {
            top: 0%;
            opacity: 0.8;
          }
        }
      `}</style>
    </div>
  );
}
