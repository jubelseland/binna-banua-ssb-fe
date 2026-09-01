"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Camera, CheckCircle2, ScanFace, MapPin, Loader2 } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

export default function CameraScannerPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [isVerifyingGPS, setIsVerifyingGPS] = useState(true);
  const [gpsVerified, setGpsVerified] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Inisialisasi Kamera
  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: "user" } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Gagal mengakses kamera:", err);
        setCameraError(t("coach_attendance_cam_error"));
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Simulasi verifikasi GPS
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVerifyingGPS(false);
      setGpsVerified(true);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const handleCapture = () => {
    if (!gpsVerified) {
      toast.error(t("coach_attendance_loc_wait"));
      return;
    }

    setIsCapturing(true);

    // Simulasi proses upload
    setTimeout(() => {
      toast.success(t("coach_attendance_success_title"), {
        description: t("coach_attendance_success_desc"),
        duration: 3000,
      });
      router.push("/pelatih/dashboard");
    }, 1500);
  };

  return (
    <div className="flex flex-col w-full h-screen bg-slate-950 text-white overflow-hidden relative font-sans select-none">
      {/* HEADER */}
      <div className="absolute top-0 inset-x-0 p-5 z-20 flex justify-between items-center bg-gradient-to-b from-black/60 to-transparent pt-8">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 flex items-center justify-center text-white transition-all cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-bold text-sm tracking-widest uppercase">
          {t("coach_attendance_selfie") || "Selfie Kehadiran"}
        </span>
        <div className="w-10 h-10"></div> {/* Spacer */}
      </div>

      {/* CAMERA VIEW (Actual feed) */}
      <div className="absolute inset-0 z-0 bg-slate-900 flex items-center justify-center overflow-hidden">
        {/* Elemen Video untuk Kamera */}
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
        />

        {cameraError && (
          <div className="absolute z-10 bg-black/70 px-4 py-3 rounded-xl text-center">
            <p className="text-sm font-semibold text-rose-400">{cameraError}</p>
            <p className="text-xs text-slate-300 mt-1">{t("coach_attendance_cam_error_desc")}</p>
          </div>
        )}

        {/* Decorative Camera UI elements */}
        <div className="w-3/4 aspect-[3/4] border-2 border-white/30 rounded-[40px] relative z-10 shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
          <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-sky-400 rounded-tl-[40px]"></div>
          <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-sky-400 rounded-tr-[40px]"></div>
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-sky-400 rounded-bl-[40px]"></div>
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-sky-400 rounded-br-[40px]"></div>
          
          {!cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center opacity-40 mix-blend-overlay pointer-events-none">
              <ScanFace className="w-32 h-32 text-white mb-4" />
              <span className="text-xs tracking-widest uppercase font-semibold drop-shadow-md">{t("coach_attendance_cam_face")}</span>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ACTION AREA */}
      <div className="absolute bottom-0 inset-x-0 p-8 pb-12 z-20 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col items-center">
        
        {/* GPS INDICATOR */}
        <div className={`mb-8 flex items-center space-x-2 px-4 py-2 rounded-full backdrop-blur-md border transition-colors ${
          isVerifyingGPS 
            ? "bg-slate-800/60 border-slate-700/50 text-slate-300" 
            : "bg-emerald-900/60 border-emerald-500/30 text-emerald-400"
        }`}>
          {isVerifyingGPS ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-xs font-semibold tracking-wide">{t("coach_attendance_loc_search")}</span>
            </>
          ) : (
            <>
              <MapPin className="w-4 h-4" />
              <span className="text-xs font-semibold tracking-wide">
                {t("coach_attendance_location_verified") || "Lokasi Terverifikasi"}
              </span>
            </>
          )}
        </div>

        {/* SHUTTER BUTTON */}
        <button
          onClick={handleCapture}
          disabled={!gpsVerified || isCapturing}
          className={`relative w-20 h-20 rounded-full flex items-center justify-center cursor-pointer transition-all ${
            !gpsVerified ? "opacity-50 cursor-not-allowed" : "hover:scale-105 active:scale-95"
          }`}
        >
          {/* Outer Ring */}
          <div className={`absolute inset-0 rounded-full border-4 ${
            isCapturing ? "border-emerald-500 scale-110" : "border-white"
          } transition-all duration-300`}></div>
          
          {/* Inner Circle */}
          <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors duration-300 ${
            isCapturing ? "bg-emerald-500" : "bg-white"
          }`}>
            {isCapturing ? (
              <CheckCircle2 className="w-8 h-8 text-white" />
            ) : (
              <Camera className="w-7 h-7 text-slate-800" />
            )}
          </div>
        </button>
      </div>

    </div>
  );
}
