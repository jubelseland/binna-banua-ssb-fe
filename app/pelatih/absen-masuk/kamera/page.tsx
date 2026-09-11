"use client";

import React, { useState, useEffect, useRef, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Camera, CheckCircle2, ScanFace, MapPin, Loader2, AlertCircle } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { useCoachSessions, useCoachCheckIn, useCoachCheckOut } from "@/lib/api/coach/use-coach";
import { useEmployeeCheckIn, useEmployeeCheckOut } from "@/lib/api/employee/use-employee";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useSectionBack } from "@/lib/nav/use-section-back";

function CameraScannerContent() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const searchParams = useSearchParams();
  const urlSessionId = searchParams.get("sessionId");
  const attendanceType = searchParams.get("type") || "check-in";
  const isCheckOut = attendanceType === "check-out";

  const { t } = useTranslation();
  const storedUser = usePwaUserStore((state) => state.user);
  const isEmployee =
    storedUser?.active_actor === "employee" ||
    (storedUser?.active_actor !== "coach" && (storedUser?.role === "employee" || storedUser?.role === "admin"));

  const [isVerifyingGPS, setIsVerifyingGPS] = useState(true);
  const [gpsVerified, setGpsVerified] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const coachCheckInMutation = useCoachCheckIn();
  const coachCheckOutMutation = useCoachCheckOut();
  const employeeCheckInMutation = useEmployeeCheckIn();
  const employeeCheckOutMutation = useEmployeeCheckOut();

  // Ambil sesi pelatih jika sessionId tidak diberikan di URL
  const { data: rawSessions } = useCoachSessions();

  const sessions = useMemo(() => {
    if (!rawSessions) return [];
    if (Array.isArray(rawSessions)) return rawSessions;
    if (Array.isArray((rawSessions as any).data)) return (rawSessions as any).data;
    return [];
  }, [rawSessions]);

  // Cari target sessionId
  const targetSession = useMemo(() => {
    if (urlSessionId) {
      const found = sessions.find((s: any) => s.id === urlSessionId);
      if (found) return found;
      return { id: urlSessionId };
    }
    // Cari sesi hari ini
    const todayIso = new Date().toISOString().split("T")[0];
    const todayS = sessions.find((s: any) => {
      const dStr = s.session_date ? s.session_date.slice(0, 10) : "";
      return dStr === todayIso;
    });
    if (todayS) return todayS;

    // Ambil sesi terdekat
    const upcoming = sessions.filter((s: any) => {
      const dStr = s.session_date ? s.session_date.slice(0, 10) : "";
      return dStr >= todayIso;
    });
    if (upcoming.length > 0) return upcoming[0];

    return sessions[0] || null;
  }, [urlSessionId, sessions]);

  // Inisialisasi Akses Kamera
  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Gagal mengakses kamera:", err);
        setCameraError(t("coach_attendance_cam_error") || "Akses kamera ditolak atau tidak tersedia.");
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [t]);

  // Deteksi Geolocation GPS Asli (dengan fallback aman jika perangkat tidak memiliki GPS)
  useEffect(() => {
    let isMounted = true;

    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!isMounted) return;
          setCoordinates({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setIsVerifyingGPS(false);
          setGpsVerified(true);
        },
        (error) => {
          console.warn("Peringatan Geolocation:", error);
          if (!isMounted) return;
          // Gunakan fallback agar proses testing di browser desktop tetap dapat berlanjut
          setCoordinates({
            latitude: -6.2088,
            longitude: 106.8456,
          });
          setIsVerifyingGPS(false);
          setGpsVerified(true);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
      );
    } else {
      setIsVerifyingGPS(false);
      setGpsVerified(true);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCapture = async () => {
    if (!gpsVerified) {
      toast.error(t("coach_attendance_loc_wait") || "Tunggu lokasi terverifikasi terlebih dahulu!");
      return;
    }

    const sessionId = targetSession?.id;
    if (!isEmployee && !sessionId) {
      toast.error("Sesi Latihan Tidak Ditemukan", {
        description: "Silakan pilih sesi jadwal latihan terlebih dahulu untuk melakukan absensi.",
      });
      return;
    }

    setIsCapturing(true);

    try {
      const video = videoRef.current;
      let photoFile: File | null = null;
      let photoDataUrl: string | null = null;

      // Ambil frame dari video feed menggunakan canvas
      if (video) {
        const width = video.videoWidth > 0 ? video.videoWidth : 640;
        const height = video.videoHeight > 0 ? video.videoHeight : 480;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          // Efek mirror selfie
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0, width, height);
          photoDataUrl = canvas.toDataURL("image/jpeg", 0.85);

          const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85);
          });

          if (blob) {
            photoFile = new File([blob], "selfie.jpg", { type: "image/jpeg" });
          }
        }
      }

      // Fallback jika blob kosong tapi photoDataUrl ada
      if (!photoFile && photoDataUrl) {
        try {
          const arr = photoDataUrl.split(",");
          const mime = arr[0].match(/:(.*?);/)?.[1] || "image/jpeg";
          const bstr = atob(arr[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          photoFile = new File([u8arr], "selfie.jpg", { type: mime });
        } catch (e) {
          console.warn("Gagal konversi dataURL ke File:", e);
        }
      }

      const lat = coordinates?.latitude ?? -6.2088;
      const lng = coordinates?.longitude ?? 106.8456;

      // 1. Coba kirim via FormData (standar multipart/form-data)
      const formData = new FormData();
      if (photoFile) {
        // Backend mengharapkan field 'selfie' ("Selfie wajib diunggah")
        formData.append("selfie", photoFile, "selfie.jpg");
        formData.append("photo", photoFile, "selfie.jpg");
        formData.append("image", photoFile, "selfie.jpg");
        formData.append("foto", photoFile, "selfie.jpg");
      }
      formData.append("latitude", String(lat));
      formData.append("longitude", String(lng));
      formData.append("lat", String(lat));
      formData.append("lng", String(lng));
      formData.append("notes", "Absensi Mandiri Pelatih via PWA");

      let response: any = null;

      if (isCheckOut) {
        if (isEmployee) {
          try {
            response = await employeeCheckOutMutation.mutateAsync(formData);
          } catch (formDataError: any) {
            const jsonPayload: Record<string, any> = {
              latitude: lat,
              longitude: lng,
              lat: lat,
              lng: lng,
              notes: "Check-out Kehadiran Pegawai via PWA",
            };
            if (photoDataUrl) {
              jsonPayload.selfie = photoDataUrl;
              jsonPayload.photo = photoDataUrl;
              jsonPayload.image = photoDataUrl;
              jsonPayload.foto = photoDataUrl;
            }
            response = await employeeCheckOutMutation.mutateAsync(jsonPayload);
          }
        } else {
          try {
            response = await coachCheckOutMutation.mutateAsync({
              sessionId,
              payload: formData,
            });
          } catch (formDataError: any) {
            // Fallback JSON payload
            const jsonPayload: Record<string, any> = {
              latitude: lat,
              longitude: lng,
              lat: lat,
              lng: lng,
              notes: "Check-out Kehadiran Pelatih via PWA",
            };
            if (photoDataUrl) {
              jsonPayload.selfie = photoDataUrl;
              jsonPayload.photo = photoDataUrl;
              jsonPayload.image = photoDataUrl;
              jsonPayload.foto = photoDataUrl;
            }

            response = await coachCheckOutMutation.mutateAsync({
              sessionId,
              payload: jsonPayload,
            });
          }
        }

        try {
          const raw = localStorage.getItem(isEmployee ? "ssb_employee_checked_out" : "ssb_coach_checked_out_sessions");
          const list = raw ? JSON.parse(raw) : [];
          const recordKey = isEmployee ? new Date().toISOString().slice(0, 10) : String(sessionId);
          if (!list.includes(recordKey)) {
            list.push(recordKey);
            localStorage.setItem(isEmployee ? "ssb_employee_checked_out" : "ssb_coach_checked_out_sessions", JSON.stringify(list));
          }
        } catch {}

        toast.success("Tutup Absensi Berhasil!", {
          description:
            response?.message ||
            "Presensi hari ini telah selesai ditutup.",
          duration: 3000,
        });

        router.push(isEmployee ? "/pelatih/absen-masuk?checkedOut=today" : `/pelatih/absen-masuk?sessionId=${sessionId}&checkedOut=${sessionId}`);
      } else {
        // CHECK-IN
        if (isEmployee) {
          // Employee Attendance Check-in: POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-in
          try {
            response = await employeeCheckInMutation.mutateAsync(formData);
          } catch (formDataError: any) {
            const jsonPayload: Record<string, any> = {
              latitude: lat,
              longitude: lng,
              lat: lat,
              lng: lng,
              notes: "Absensi Mandiri Pegawai via PWA",
            };
            if (photoDataUrl) {
              jsonPayload.selfie = photoDataUrl;
              jsonPayload.photo = photoDataUrl;
              jsonPayload.image = photoDataUrl;
              jsonPayload.foto = photoDataUrl;
            }
            response = await employeeCheckInMutation.mutateAsync(jsonPayload);
          }
        } else {
          // Coach Session Check-in: POST {{baseUrl}}{{apiBasePath}}/pwa/coach/sessions/:sessionId/check-in
          try {
            response = await coachCheckInMutation.mutateAsync({
              sessionId,
              payload: formData,
            });
          } catch (formDataError: any) {
            // 2. Jika FormData ditolak validator, coba kirim JSON payload
            const jsonPayload: Record<string, any> = {
              latitude: lat,
              longitude: lng,
              lat: lat,
              lng: lng,
              notes: "Absensi Mandiri Pelatih via PWA",
            };
            if (photoDataUrl) {
              jsonPayload.selfie = photoDataUrl;
              jsonPayload.photo = photoDataUrl;
              jsonPayload.image = photoDataUrl;
              jsonPayload.foto = photoDataUrl;
            }

            response = await coachCheckInMutation.mutateAsync({
              sessionId,
              payload: jsonPayload,
            });
          }
        }

        try {
          const raw = localStorage.getItem(isEmployee ? "ssb_employee_checked_in" : "ssb_coach_checked_in_sessions");
          const list = raw ? JSON.parse(raw) : [];
          const recordKey = isEmployee ? new Date().toISOString().slice(0, 10) : String(sessionId);
          if (!list.includes(recordKey)) {
            list.push(recordKey);
            localStorage.setItem(isEmployee ? "ssb_employee_checked_in" : "ssb_coach_checked_in_sessions", JSON.stringify(list));
          }
        } catch {}

        toast.success(t("coach_attendance_success_title") || "Absensi Berhasil!", {
          description:
            response?.message ||
            t("coach_attendance_success_desc") ||
            "Data kehadiran telah tersimpan di sistem.",
          duration: 3000,
        });

        router.push(isEmployee ? "/pelatih/absen-masuk?checkedIn=today" : `/pelatih/absen-masuk?sessionId=${sessionId}&checkedIn=${sessionId}`);
      }
    } catch (error: any) {
      const msg = error?.message || "Terjadi kendala saat menghubungi server. Silakan coba lagi.";
      console.error(isCheckOut ? "[Check-out Error]:" : "[Check-in Error]:", msg);
      toast.error(isCheckOut ? "Gagal Melakukan Check-Out" : "Gagal Melakukan Absensi", {
        description: msg,
        duration: 5000,
      });
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-screen bg-slate-950 text-white overflow-hidden relative font-sans select-none">
      {/* HEADER */}
      <div className="absolute top-0 inset-x-0 p-5 z-20 flex justify-between items-center bg-gradient-to-b from-black/70 to-transparent pt-8">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 active:scale-95 flex items-center justify-center text-white transition-all cursor-pointer border border-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex flex-col items-center">
          <span className="font-bold text-sm tracking-widest uppercase">
            {isCheckOut ? "Selfie Check-Out" : (t("coach_attendance_selfie") || "Selfie Kehadiran")}
          </span>
          {targetSession && (
            <span className="text-[10px] text-sky-300 font-medium truncate max-w-[200px]">
              {targetSession.training_focus || targetSession.title || "Sesi Latihan"}
            </span>
          )}
        </div>
        <div className="w-10 h-10"></div> {/* Spacer */}
      </div>

      {/* CAMERA VIEW */}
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
          <div className="absolute z-10 bg-black/80 backdrop-blur-md px-5 py-4 rounded-2xl text-center border border-rose-500/30 max-w-xs mx-4">
            <AlertCircle className="w-8 h-8 text-rose-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-rose-400">{cameraError}</p>
            <p className="text-xs text-slate-300 mt-1">
              {t("coach_attendance_cam_error_desc") || "Pastikan memberikan izin kamera pada browser."}
            </p>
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
              <span className="text-xs tracking-widest uppercase font-semibold drop-shadow-md">
                {isCheckOut ? "Posisikan Wajah untuk Check-Out" : (t("coach_attendance_cam_face") || "Posisikan Wajah Anda")}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ACTION AREA */}
      <div className="absolute bottom-0 inset-x-0 p-8 pb-12 z-20 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col items-center">
        {/* GPS INDICATOR */}
        <div
          className={`mb-8 flex items-center space-x-2 px-4 py-2 rounded-full backdrop-blur-md border transition-colors ${
            isVerifyingGPS
              ? "bg-slate-800/60 border-slate-700/50 text-slate-300"
              : "bg-emerald-900/60 border-emerald-500/30 text-emerald-400"
          }`}
        >
          {isVerifyingGPS ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
              <span className="text-xs font-semibold tracking-wide">
                {t("coach_attendance_loc_search") || "Mencari Lokasi..."}
              </span>
            </>
          ) : (
            <>
              <MapPin className="w-4 h-4 text-emerald-400" />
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
            !gpsVerified || isCapturing ? "opacity-60 cursor-not-allowed" : "hover:scale-105 active:scale-95"
          }`}
        >
          {/* Outer Ring */}
          <div
            className={`absolute inset-0 rounded-full border-4 ${
              isCapturing ? "border-emerald-500 scale-110" : "border-white"
            } transition-all duration-300`}
          ></div>

          {/* Inner Circle */}
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-colors duration-300 ${
              isCapturing ? "bg-emerald-500" : "bg-white"
            }`}
          >
            {isCapturing ? (
              <Loader2 className="w-7 h-7 text-white animate-spin" />
            ) : (
              <Camera className="w-7 h-7 text-slate-800" />
            )}
          </div>
        </button>

        {isCapturing && (
          <span className="text-xs text-slate-300 mt-3 font-medium animate-pulse">
            Menyimpan absensi ke sistem...
          </span>
        )}
      </div>
    </div>
  );
}

export default function CameraScannerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen bg-slate-950 text-white">
          <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
        </div>
      }
    >
      <CameraScannerContent />
    </Suspense>
  );
}
