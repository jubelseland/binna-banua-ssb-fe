"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  QrCode,
  RefreshCw,
  ScanFace,
} from "lucide-react";
import { useSectionBack } from "@/lib/nav/use-section-back";
import {
  useStudentSessionCheckIn,
  useStudentSessions,
} from "@/lib/api/students/use-students";
import {
  getStudentSessionId,
  pickStudentCheckInSession,
  resolveStudentSessionTitle,
  unwrapStudentSessions,
} from "@/lib/api/students/student-session.utils";
import { formatAttendanceErrorMessage } from "@/lib/api/coach/coach-checkin.utils";
import { useTranslation } from "@/store/i18n-store";
import { FaceScanRing } from "./face-scan-ring";
import {
  detectStructuredFaceInGuide,
  faceBoxToScreenOval,
  getSharedFaceDetector,
  idleFaceOval,
  isFaceInCenterOval,
  pickBestFaceBox,
  cropFaceSelfie,
  type ScreenOval,
} from "../_utils/face-detect";
import { getStudentCheckInGps } from "../_utils/gps";
import { getLocalIsoDate } from "../_utils/today";

interface FaceCheckinViewProps {
  onSwitchToQr: () => void;
}

type CheckinResult = {
  success: boolean;
  message: string;
  sessionName?: string;
  sessionDate?: string;
};

export function FaceCheckinView({ onSwitchToQr }: FaceCheckinViewProps) {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const { t } = useTranslation();
  const checkInMutation = useStudentSessionCheckIn();

  const todayIso = useMemo(() => getLocalIsoDate(), []);
  const { data: sessionsResponse, isLoading: isSessionsLoading } =
    useStudentSessions();

  const activeSession = useMemo(() => {
    const sessions = unwrapStudentSessions(sessionsResponse);
    const todaySessions = sessions.filter((session) => {
      const date = String(
        session.session_date || session.date || session.tanggal || "",
      ).slice(0, 10);
      return date === todayIso;
    });
    return pickStudentCheckInSession(
      todaySessions.length > 0 ? todaySessions : sessions,
    );
  }, [sessionsResponse, todayIso]);

  const sessionId = getStudentSessionId(activeSession);
  const sessionTitle = activeSession
    ? resolveStudentSessionTitle(activeSession)
    : t("student_scan_school");

  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectRafRef = useRef<number | null>(null);
  const detectCancelRef = useRef(false);
  const gpsRef = useRef({ latitude: 0, longitude: 0 });
  const faceLockRef = useRef({ hits: 0, misses: 0, detected: false });
  const displayOvalRef = useRef<ScreenOval | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStartingCamera, setIsStartingCamera] = useState(true);
  const [isFaceDetected, setIsFaceDetected] = useState(false);
  const [displayOval, setDisplayOval] = useState<ScreenOval | null>(null);
  const [isVerifyingGPS, setIsVerifyingGPS] = useState(true);
  const [gpsVerified, setGpsVerified] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [result, setResult] = useState<CheckinResult | null>(null);

  const stopCamera = useCallback(() => {
    detectCancelRef.current = true;
    if (detectRafRef.current) {
      window.cancelAnimationFrame(detectRafRef.current);
      detectRafRef.current = null;
    }
    const stream = streamRef.current;
    streamRef.current = null;
    stream?.getTracks().forEach((track) => track.stop());
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startFaceLoop = useCallback(() => {
    if (detectRafRef.current) {
      window.cancelAnimationFrame(detectRafRef.current);
      detectRafRef.current = null;
    }

    detectCancelRef.current = false;
    faceLockRef.current = { hits: 0, misses: 0, detected: false };
    setIsFaceDetected(false);

    let inFlight = false;
    let lastRun = 0;

    const tick = async (now: number) => {
      if (detectCancelRef.current) return;
      detectRafRef.current = window.requestAnimationFrame(tick);
      if (inFlight || now - lastRun < 140) return;

      const video = videoRef.current;
      const overlay = overlayRef.current;
      if (!video || !overlay || video.readyState < 2 || video.videoWidth < 8) {
        return;
      }

      lastRun = now;
      inFlight = true;
      try {
        const detector = await getSharedFaceDetector();
        if (detectCancelRef.current) return;

        const boxes = detector ? await detector.detect(video, now) : [];
        if (detectCancelRef.current) return;

        const idle = idleFaceOval(overlay);
        displayOvalRef.current = idle;
        const best = pickBestFaceBox(boxes);
        const tracked = best
          ? faceBoxToScreenOval(video, best, overlay, true)
          : null;
        const overlayRect = overlay.getBoundingClientRect();
        const structured = !detector
          ? detectStructuredFaceInGuide(
              video,
              new DOMRect(
                overlayRect.left + idle.cx - idle.rx,
                overlayRect.top + idle.cy - idle.ry,
                idle.rx * 2,
                idle.ry * 2,
              ),
              true,
            )
          : false;
        const good = tracked
          ? isFaceInCenterOval(tracked, idle)
          : structured;
        const lock = faceLockRef.current;

        if (good) {
          lock.hits += 1;
          lock.misses = 0;
          if (!lock.detected && lock.hits >= 2) {
            lock.detected = true;
            setIsFaceDetected(true);
          }
        } else {
          lock.misses += 1;
          lock.hits = 0;
          if (lock.detected && lock.misses >= 4) {
            lock.detected = false;
            setIsFaceDetected(false);
          } else if (!lock.detected) {
            setIsFaceDetected(false);
          }
        }
      } catch {
        if (!detectCancelRef.current) {
          setIsFaceDetected(false);
        }
      } finally {
        inFlight = false;
      }
    };

    detectRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const startCamera = useCallback(async () => {
    setIsStartingCamera(true);
    setCameraError(null);

    const constraints: MediaStreamConstraints[] = [
      { video: { facingMode: { exact: "user" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
      { video: { facingMode: "user" }, audio: false },
      { video: true, audio: false },
    ];

    void getSharedFaceDetector();

    let lastError: unknown = null;
    for (const constraint of constraints) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraint);
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        startFaceLoop();
        setIsStartingCamera(false);
        return;
      } catch (error) {
        lastError = error;
      }
    }

    const message =
      lastError instanceof Error
        ? lastError.message
        : "Izinkan akses kamera untuk mengambil foto presensi.";
    setCameraError(message);
    setIsStartingCamera(false);
  }, [startFaceLoop]);

  useEffect(() => {
    void startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  useEffect(() => {
    const updateIdle = () => {
      const overlay = overlayRef.current;
      if (!overlay || overlay.clientWidth < 8) return;
      const idle = idleFaceOval(overlay);
      displayOvalRef.current = idle;
      setDisplayOval(idle);
    };

    updateIdle();
    const overlay = overlayRef.current;
    const observer = overlay ? new ResizeObserver(updateIdle) : null;
    if (overlay) observer?.observe(overlay);
    window.addEventListener("resize", updateIdle);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateIdle);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsVerifyingGPS(true);

    void getStudentCheckInGps().then((coords) => {
      if (cancelled) return;
      gpsRef.current = {
        latitude: coords.latitude,
        longitude: coords.longitude,
      };
      setGpsVerified(true);
      setIsVerifyingGPS(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCapture = async () => {
    if (isCapturing || !gpsVerified || cameraError || !isFaceDetected) return;

    if (!sessionId) {
      toast.error(t("student_scan_no_session"), {
        description: t("student_scan_no_session_desc"),
      });
      return;
    }

    const video = videoRef.current;
    const overlay = overlayRef.current;
    const oval = displayOvalRef.current;
    if (!video || !overlay || !oval) return;

    setIsCapturing(true);
    try {
      const blob = await cropFaceSelfie(video, overlay, oval);
      const photoFile = new File([blob], "selfie.jpg", { type: "image/jpeg" });
      const formData = new FormData();
      formData.append("selfie", photoFile, "selfie.jpg");
      formData.append("latitude", String(gpsRef.current.latitude));
      formData.append("longitude", String(gpsRef.current.longitude));
      formData.append("lat", String(gpsRef.current.latitude));
      formData.append("lng", String(gpsRef.current.longitude));

      const response = await checkInMutation.mutateAsync({
        sessionId,
        payload: formData,
      });

      const payload =
        response && typeof response === "object" && "data" in response
          ? (response as { data?: Record<string, unknown>; message?: string }).data
          : (response as Record<string, unknown> | undefined);
      const session =
        payload && typeof payload.session === "object"
          ? (payload.session as Record<string, unknown>)
          : undefined;
      const apiMessage =
        (response &&
          typeof response === "object" &&
          typeof (response as { message?: unknown }).message === "string" &&
          (response as { message: string }).message) ||
        (typeof payload?.message === "string" ? payload.message : "");
      const sessionName =
        (typeof session?.name === "string" && session.name) ||
        (typeof session?.title === "string" && session.title) ||
        sessionTitle;
      const sessionDate =
        (typeof session?.session_date === "string" && session.session_date) ||
        (typeof session?.date === "string" && session.date) ||
        todayIso;

      setResult({
        success: true,
        message: apiMessage || t("student_scan_already"),
        sessionName,
        sessionDate,
      });
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status;
      const rawMsg = String((error as { message?: string })?.message || "").toLowerCase();
      const alreadyChecked =
        status === 409 ||
        rawMsg.includes("sudah") ||
        rawMsg.includes("already") ||
        rawMsg.includes("conflict") ||
        rawMsg.includes("tercatat");

      if (alreadyChecked) {
        setResult({
          success: true,
          message: t("student_scan_already"),
          sessionName: sessionTitle,
          sessionDate: todayIso,
        });
        return;
      }

      setResult({
        success: false,
        message: formatAttendanceErrorMessage(
          error,
          "Gagal mencatat presensi. Coba lagi.",
        ),
      });
    } finally {
      setIsCapturing(false);
    }
  };

  const canCapture =
    Boolean(sessionId) &&
    gpsVerified &&
    isFaceDetected &&
    !isCapturing &&
    !cameraError &&
    !result;

  return (
    <div className="relative flex h-[100dvh] w-full select-none flex-col overflow-hidden bg-black font-sans text-white">
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-slate-950">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full scale-x-[-1] object-cover"
        />
      </div>
      <div ref={overlayRef} className="pointer-events-none absolute inset-0 z-10">
        {displayOval && !result && (
          <FaceScanRing oval={displayOval} locked={isFaceDetected} />
        )}
      </div>

      <div className="relative z-20 flex items-center justify-between bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 pb-6 pt-[calc(var(--safe-top)+0.75rem)]">
        <button
          type="button"
          onClick={goBack}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/40 text-white shadow-md backdrop-blur-md transition-all hover:bg-black/60 active:scale-95"
          aria-label="Kembali"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center">
          <h1 className="text-sm font-bold tracking-tight text-white drop-shadow-md">
            {t("student_scan_face_title")}
          </h1>
          <span className="text-[10px] font-medium text-sky-300 drop-shadow-sm">
            {sessionTitle}
          </span>
        </div>

        <button
          type="button"
          onClick={onSwitchToQr}
          title={t("student_scan_switch_qr")}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/40 text-white backdrop-blur-md transition-all hover:bg-black/60 active:scale-95"
        >
          <QrCode className="h-5 w-5" />
        </button>
      </div>

      {isStartingCamera && !cameraError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-md">
          <Loader2 className="mb-3 h-10 w-10 animate-spin text-sky-400" />
          <p className="text-sm font-medium text-white/80">Membuka kamera...</p>
        </div>
      )}

      {cameraError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 p-6 backdrop-blur-md">
          <div className="max-w-sm rounded-3xl border border-rose-500/30 bg-slate-900 p-6 text-center shadow-2xl">
            <AlertCircle className="mx-auto mb-3 h-12 w-12 text-rose-400" />
            <h3 className="mb-1 text-sm font-bold text-white">Akses Kamera Diperlukan</h3>
            <p className="mb-4 text-xs text-rose-200">{cameraError}</p>
            <button
              type="button"
              onClick={() => void startCamera()}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-rose-500 active:scale-95"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      <div className="relative z-20 mt-auto bg-gradient-to-t from-black via-black/70 to-transparent">
        <div className="mx-auto flex w-full max-w-sm flex-col items-center px-5 pt-16 pb-[calc(var(--safe-bottom)+0.85rem)]">
          {!sessionId && !isSessionsLoading && (
            <p className="mb-2.5 text-center text-[11px] font-medium text-amber-200">
              {t("student_scan_no_session")}
            </p>
          )}

          <div className="mb-3 flex items-center justify-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                isVerifyingGPS
                  ? "bg-amber-500/15 text-amber-200"
                  : gpsVerified
                    ? "bg-emerald-500/15 text-emerald-200"
                    : "bg-rose-500/15 text-rose-200"
              }`}
            >
              {isVerifyingGPS ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : gpsVerified ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <MapPin className="h-3 w-3" />
              )}
              {isVerifyingGPS
                ? t("student_scan_gps_checking")
                : gpsVerified
                  ? t("student_scan_gps_ok")
                  : t("student_scan_gps_fail")}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                isFaceDetected
                  ? "bg-teal-500/15 text-teal-200"
                  : "bg-rose-500/15 text-rose-200"
              }`}
            >
              {isFaceDetected ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <ScanFace className="h-3 w-3" />
              )}
              {isFaceDetected
                ? t("student_scan_face_detect")
                : t("student_scan_face_missing")}
            </span>
          </div>

          <button
            type="button"
            disabled={!canCapture}
            onClick={() => void handleCapture()}
            className={`flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold tracking-wide transition-all active:scale-[0.98] ${
              !canCapture
                ? "cursor-not-allowed bg-white/8 text-white/35"
                : "cursor-pointer bg-sky-400 text-slate-950 hover:bg-sky-300"
            }`}
          >
            {isCapturing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("student_scan_processing")}</span>
              </>
            ) : !isFaceDetected ? (
              <span>{t("student_scan_wait_face")}</span>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                <span>{t("student_scan_capture")}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            key="face-checkin-result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-end justify-center bg-black/78 p-4 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              initial={{ y: 48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 32, opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="w-full max-w-sm rounded-[28px] border border-white/15 bg-black/80 p-6 text-center shadow-[0_-18px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)]"
            >
              {result.success ? (
                <>
                  <div className="relative mx-auto mb-4 h-24 w-24">
                    <motion.div
                      initial={{ scale: 0.7, opacity: 0.7 }}
                      animate={{ scale: 1.55, opacity: 0 }}
                      transition={{ duration: 0.7, ease: "easeOut" }}
                      className="absolute inset-0 rounded-full border border-white/50"
                    />
                    <motion.div
                      initial={{ scale: 0.45, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 420, damping: 16 }}
                      className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white text-black"
                    >
                      <CheckCircle2 className="h-12 w-12" />
                    </motion.div>
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-white">
                    {t("student_scan_success")}
                  </h3>
                  <p className="mt-2 px-2 text-[13px] leading-relaxed text-white/65">
                    {result.message}
                  </p>
                  {result.sessionName && (
                    <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3 text-left">
                      <span className="block text-[10px] font-medium tracking-wider text-white/45 uppercase">
                        Sesi latihan
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold text-white">
                        {result.sessionName}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col space-y-2 pt-5">
                    <button
                      type="button"
                      onClick={() => {
                        const rawDate = result.sessionDate;
                        if (rawDate && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
                          router.push(`/siswa/jadwal?date=${rawDate.substring(0, 10)}`);
                          return;
                        }
                        router.push("/siswa/jadwal");
                      }}
                      className="w-full cursor-pointer rounded-2xl bg-white py-3.5 text-sm font-semibold text-black transition-transform active:scale-[0.98]"
                    >
                      {t("student_scan_see_schedule")}
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push("/siswa/dashboard")}
                      className="w-full cursor-pointer py-3 text-xs font-medium text-white/55 hover:text-white"
                    >
                      {t("student_scan_home")}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/8 text-white">
                    <AlertCircle className="h-10 w-10" />
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-white">
                    {t("student_scan_failed")}
                  </h3>
                  <p className="mt-2 px-2 text-[13px] leading-relaxed text-white/65">
                    {result.message}
                  </p>
                  <div className="flex flex-col space-y-2 pt-5">
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="flex w-full cursor-pointer items-center justify-center space-x-2 rounded-2xl bg-white py-3.5 text-sm font-semibold text-black transition-transform active:scale-[0.98]"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>{t("student_scan_retry")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSwitchToQr}
                      className="w-full cursor-pointer py-3 text-xs font-medium text-white/55 hover:text-white"
                    >
                      {t("student_scan_switch_qr")}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
