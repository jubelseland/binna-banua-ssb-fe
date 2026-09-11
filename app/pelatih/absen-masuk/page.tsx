"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Camera,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Sparkles,
  Calendar,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";

import {
  useCoachSessions,
  useCoachCheckOut,
  useCoachSessionDetail,
  useCoachSessionAttendance,
  useCoachAttendanceHistory,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeCheckOut,
  useEmployeeTodayAttendance,
  useEmployeeAttendanceHistory,
} from "@/lib/api/employee/use-employee";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { schedulesService } from "@/lib/api/schedules/schedules.service";
import { useSectionBack } from "@/lib/nav/use-section-back";

function CoachAttendanceDashboardContent() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const searchParams = useSearchParams();
  const urlSessionId =
    searchParams.get("sessionId") ||
    searchParams.get("checkedIn") ||
    searchParams.get("checkedOut");
  const checkedInParam = searchParams.get("checkedIn");
  const checkedOutParam = searchParams.get("checkedOut");

  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const [time, setTime] = useState(new Date());
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(() => urlSessionId || null);

  // Ambil data sesi jadwal pelatih dari API
  const { data: rawSessions, isLoading: isLoadingSessions, refetch: refetchSessions } = useCoachSessions();
  const checkOutMutation = useCoachCheckOut();
  const employeeCheckOutMutation = useEmployeeCheckOut();
  const { data: rawEmployeeToday, refetch: refetchEmployeeToday } = useEmployeeTodayAttendance({ enabled: isEmployee });
  const { data: rawEmployeeHistory, refetch: refetchEmployeeHistory } = useEmployeeAttendanceHistory(undefined, { enabled: isEmployee });

  // Cari tanggal hari ini (format YYYY-MM-DD)
  const todayIso = useMemo(() => {
    const y = time.getFullYear();
    const m = String(time.getMonth() + 1).padStart(2, "0");
    const d = String(time.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [time]);

  // Local state untuk tracking session yang sudah diabsen & checkout di sesi pelatih
  const [checkedInSessions, setCheckedInSessions] = useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("ssb_coach_checked_in_sessions");
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) return new Set(list.map((id) => String(id)));
        }
      } catch {}
    }
    return new Set();
  });

  const [checkedOutSessions, setCheckedOutSessions] = useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("ssb_coach_checked_out_sessions");
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) return new Set(list.map((id) => String(id)));
        }
      } catch {}
    }
    return new Set();
  });

  // Local state untuk tracking absensi pegawai (per hari, format YYYY-MM-DD)
  const [employeeCheckedInDates, setEmployeeCheckedInDates] = useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("ssb_employee_checked_in");
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) return new Set(list.map((d) => String(d)));
        }
      } catch {}
    }
    return new Set();
  });

  const [employeeCheckedOutDates, setEmployeeCheckedOutDates] = useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("ssb_employee_checked_out");
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) return new Set(list.map((d) => String(d)));
        }
      } catch {}
    }
    return new Set();
  });

  const [isCheckingOut, setIsCheckingOut] = useState(false);

  useEffect(() => {
    if (checkedInParam) {
      if (isEmployee) {
        const dateKey = checkedInParam === "today" ? todayIso : String(checkedInParam);
        setEmployeeCheckedInDates((prev) => {
          const next = new Set(prev).add(dateKey);
          try {
            localStorage.setItem("ssb_employee_checked_in", JSON.stringify(Array.from(next)));
          } catch {}
          return next;
        });
      } else {
        const sid = String(checkedInParam);
        setCheckedInSessions((prev) => {
          const next = new Set(prev).add(sid);
          try {
            localStorage.setItem("ssb_coach_checked_in_sessions", JSON.stringify(Array.from(next)));
          } catch {}
          return next;
        });
        setSelectedSessionId(sid);
      }
    }
    if (checkedOutParam) {
      if (isEmployee) {
        const dateKey = checkedOutParam === "today" ? todayIso : String(checkedOutParam);
        setEmployeeCheckedOutDates((prev) => {
          const next = new Set(prev).add(dateKey);
          try {
            localStorage.setItem("ssb_employee_checked_out", JSON.stringify(Array.from(next)));
          } catch {}
          return next;
        });
      } else {
        const sid = String(checkedOutParam);
        setCheckedOutSessions((prev) => {
          const next = new Set(prev).add(sid);
          try {
            localStorage.setItem("ssb_coach_checked_out_sessions", JSON.stringify(Array.from(next)));
          } catch {}
          return next;
        });
        setSelectedSessionId(sid);
      }
    }
  }, [checkedInParam, checkedOutParam, isEmployee, todayIso]);

  // Live timer jam
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const formattedDate = time.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const sessions = useMemo(() => {
    if (!rawSessions) return [];
    if (Array.isArray(rawSessions)) return rawSessions;
    if (Array.isArray((rawSessions as any).data)) return (rawSessions as any).data;
    return [];
  }, [rawSessions]);

  // Sesi hari ini
  const todaySessions = useMemo(() => {
    return sessions.filter((s: any) => {
      const dateStr = s.session_date ? s.session_date.slice(0, 10) : "";
      return dateStr === todayIso;
    });
  }, [sessions, todayIso]);

  // Sesi aktif/terpilih
  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = sessions.find((s: any) => String(s.id) === String(selectedSessionId));
      if (found) return found;
    }
    if (todaySessions.length > 0) {
      return todaySessions[0];
    }
    // Jika tidak ada sesi hari ini, ambil sesi terdekat yang ada
    const upcoming = sessions.filter((s: any) => {
      const dateStr = s.session_date ? s.session_date.slice(0, 10) : "";
      return dateStr >= todayIso;
    });
    if (upcoming.length > 0) return upcoming[0];
    return sessions[0] || null;
  }, [sessions, selectedSessionId, todaySessions, todayIso]);

  const activeSessionId = activeSession?.id ? String(activeSession.id) : null;
  const { data: sessionDetail, refetch: refetchSessionDetail } = useCoachSessionDetail(activeSessionId);
  const { data: sessionAttendance, refetch: refetchSessionAttendance } = useCoachSessionAttendance(activeSessionId);
  const { data: attendanceHistory, refetch: refetchAttendanceHistory } = useCoachAttendanceHistory();

  // Parsing data presensi hari ini untuk pegawai dari server
  const employeeTodayData = useMemo(() => {
    if (!rawEmployeeToday) return null;
    if (typeof rawEmployeeToday === "object" && "data" in rawEmployeeToday && rawEmployeeToday.data) {
      return rawEmployeeToday.data;
    }
    return rawEmployeeToday;
  }, [rawEmployeeToday]);

  const employeeHasCheckedIn = useMemo(() => {
    if (!employeeTodayData || typeof employeeTodayData !== "object") return false;
    if (employeeTodayData.check_in_at || employeeTodayData.checked_in_at) return true;
    const status = String(
      employeeTodayData.status ||
      employeeTodayData.attendance_status ||
      employeeTodayData.presence_status ||
      ""
    ).toLowerCase().trim();
    if (["present", "hadir", "checked_in", "completed", "attended", "checkedin"].includes(status)) {
      return true;
    }
    if (employeeTodayData.selfie || employeeTodayData.photo || employeeTodayData.image) return true;
    if (employeeTodayData.is_checked_in || employeeTodayData.has_checked_in) return true;
    return false;
  }, [employeeTodayData]);

  const employeeHasCheckedOut = useMemo(() => {
    if (!employeeTodayData || typeof employeeTodayData !== "object") return false;
    if (employeeTodayData.check_out_at || employeeTodayData.checked_out_at) return true;
    const status = String(
      employeeTodayData.status ||
      employeeTodayData.attendance_status ||
      ""
    ).toLowerCase().trim();
    if (["completed", "closed", "checked_out", "checkedout", "selesai"].includes(status)) {
      return true;
    }
    if (employeeTodayData.is_checked_out || employeeTodayData.has_checked_out) return true;
    return false;
  }, [employeeTodayData]);

  // Parsing riwayat presensi pegawai dari GET /pwa/employee/attendance
  const employeeHistoryList = useMemo(() => {
    if (!rawEmployeeHistory) return [];
    if (Array.isArray(rawEmployeeHistory)) return rawEmployeeHistory;
    if (Array.isArray((rawEmployeeHistory as any).data)) return (rawEmployeeHistory as any).data;
    return [];
  }, [rawEmployeeHistory]);

  // Selalu trigger pembaruan data terkini dari server saat komponen dimuat
  useEffect(() => {
    if (isEmployee) {
      refetchEmployeeToday();
      refetchEmployeeHistory();
    } else {
      refetchSessions();
      if (activeSessionId) {
        refetchSessionDetail();
        refetchSessionAttendance();
      }
      refetchAttendanceHistory();
    }
  }, [isEmployee, activeSessionId, refetchEmployeeToday, refetchEmployeeHistory, refetchSessions, refetchSessionDetail, refetchSessionAttendance, refetchAttendanceHistory]);

  // Helper memeriksa status hadir/check-in dari objek attendance
  const checkItemPresent = (item: any): boolean => {
    if (!item || typeof item !== "object") return false;

    const status = String(
      item.status ||
      item.attendance_status ||
      item.coach_attendance_status ||
      item.presence_status ||
      item.state ||
      ""
    ).toLowerCase().trim();

    if (["present", "hadir", "checked_in", "completed", "attended", "checkedin"].includes(status)) {
      return true;
    }

    if (item.checked_in_at || item.check_in_at || item.coach_checked_in_at) {
      return true;
    }

    // Foto selfie atau rekaman absensi yang tersimpan di admin/backend
    if (item.selfie || item.selfie_path || item.photo_path || item.photo_url || item.image_path) {
      return true;
    }

    if (item.has_checked_in === true || item.is_checked_in === true || item.has_coach_checked_in === true) {
      return true;
    }

    return false;
  };

  const checkItemCheckedOut = (item: any): boolean => {
    if (!item || typeof item !== "object") return false;

    const status = String(
      item.status ||
      item.attendance_status ||
      item.coach_attendance_status ||
      ""
    ).toLowerCase().trim();

    if (["completed", "closed", "checked_out", "checkedout", "selesai"].includes(status)) {
      return true;
    }

    if (item.checked_out_at || item.check_out_at || item.coach_checked_out_at) {
      return true;
    }

    if (item.has_checked_out === true || item.is_checked_out === true) {
      return true;
    }

    return false;
  };

  // Periksa apakah sesi ini sudah check-in
  const isCheckedIn = useMemo(() => {
    if (isEmployee) {
      return (
        employeeHasCheckedIn ||
        employeeCheckedInDates.has(todayIso) ||
        checkedInParam === "today" ||
        Boolean(checkedInParam)
      );
    }
    if (!activeSession) return false;
    const sid = String(activeSession.id);
    if (checkedInSessions.has(sid)) return true;

    const inspectTarget = (target: any): boolean => {
      if (!target || typeof target !== "object") return false;

      if (checkItemPresent(target)) return true;

      // Handle array or object under 'attendance'
      if (Array.isArray(target.attendance) && target.attendance.some(checkItemPresent)) return true;
      if (target.attendance && typeof target.attendance === "object" && checkItemPresent(target.attendance)) return true;

      // Handle array or object under 'attendances'
      if (Array.isArray(target.attendances) && target.attendances.some(checkItemPresent)) return true;
      if (target.attendances && typeof target.attendances === "object" && checkItemPresent(target.attendances)) return true;

      // Handle coach_attendance
      if (Array.isArray(target.coach_attendance) && target.coach_attendance.some(checkItemPresent)) return true;
      if (target.coach_attendance && typeof target.coach_attendance === "object" && checkItemPresent(target.coach_attendance)) return true;

      // Handle coach_attendances
      if (Array.isArray(target.coach_attendances) && target.coach_attendances.some(checkItemPresent)) return true;

      // Handle my_attendance / user_attendance
      if (target.my_attendance && checkItemPresent(target.my_attendance)) return true;
      if (target.user_attendance && checkItemPresent(target.user_attendance)) return true;

      // Handle coach object
      if (target.coach && typeof target.coach === "object") {
        if (checkItemPresent(target.coach)) return true;
        if (target.coach.attendance && checkItemPresent(target.coach.attendance)) return true;
        if (Array.isArray(target.coach.attendances) && target.coach.attendances.some(checkItemPresent)) return true;
      }

      // Check session status opened
      const status = String(target.status || "").toLowerCase().trim();
      if (["opened", "in_progress", "open", "dibuka"].includes(status)) return true;
      if (Boolean(target.attendance_opened_at) && !target.attendance_closed_at) return true;

      return false;
    };

    if (inspectTarget(activeSession)) return true;
    if (inspectTarget(sessionDetail)) return true;
    if (inspectTarget(sessionAttendance)) return true;

    // Periksa riwayat kehadiran dari endpoint attendance
    if (Array.isArray(attendanceHistory)) {
      const foundInHistory = attendanceHistory.some((att: any) => {
        const attSid = String(att.session_id || att.schedule_id || att.id || "");
        const attDate = att.session_date || att.date || (att.created_at ? att.created_at.slice(0, 10) : "");
        const sessionDate = activeSession.session_date ? activeSession.session_date.slice(0, 10) : "";

        const matchSession = attSid === sid || (Boolean(attDate) && Boolean(sessionDate) && attDate === sessionDate);
        return matchSession && checkItemPresent(att);
      });
      if (foundInHistory) return true;
    }

    return false;
  }, [activeSession, sessionDetail, sessionAttendance, attendanceHistory, checkedInSessions, isEmployee, employeeHasCheckedIn, employeeCheckedInDates, todayIso, checkedInParam]);

  // Periksa apakah sesi ini sudah check-out
  const isCheckedOut = useMemo(() => {
    if (isEmployee) {
      return (
        employeeHasCheckedOut ||
        employeeCheckedOutDates.has(todayIso) ||
        checkedOutParam === "today" ||
        Boolean(checkedOutParam)
      );
    }
    if (!activeSession) return false;
    const sid = String(activeSession.id);
    if (checkedOutSessions.has(sid)) return true;

    const inspectTargetOut = (target: any): boolean => {
      if (!target || typeof target !== "object") return false;

      if (checkItemCheckedOut(target)) return true;

      if (Array.isArray(target.attendance) && target.attendance.some(checkItemCheckedOut)) return true;
      if (target.attendance && typeof target.attendance === "object" && checkItemCheckedOut(target.attendance)) return true;

      if (Array.isArray(target.attendances) && target.attendances.some(checkItemCheckedOut)) return true;
      if (target.attendances && typeof target.attendances === "object" && checkItemCheckedOut(target.attendances)) return true;

      if (Array.isArray(target.coach_attendance) && target.coach_attendance.some(checkItemCheckedOut)) return true;
      if (target.coach_attendance && typeof target.coach_attendance === "object" && checkItemCheckedOut(target.coach_attendance)) return true;

      if (Array.isArray(target.coach_attendances) && target.coach_attendances.some(checkItemCheckedOut)) return true;

      if (target.my_attendance && checkItemCheckedOut(target.my_attendance)) return true;
      if (target.user_attendance && checkItemCheckedOut(target.user_attendance)) return true;

      if (Boolean(target.attendance_closed_at) || target.is_completed) return true;

      return false;
    };

    if (inspectTargetOut(activeSession)) return true;
    if (inspectTargetOut(sessionDetail)) return true;
    if (inspectTargetOut(sessionAttendance)) return true;

    if (Array.isArray(attendanceHistory)) {
      const foundInHistoryOut = attendanceHistory.some((att: any) => {
        const attSid = String(att.session_id || att.schedule_id || att.id || "");
        const attDate = att.session_date || att.date || (att.created_at ? att.created_at.slice(0, 10) : "");
        const sessionDate = activeSession.session_date ? activeSession.session_date.slice(0, 10) : "";

        const matchSession = attSid === sid || (Boolean(attDate) && Boolean(sessionDate) && attDate === sessionDate);
        return matchSession && checkItemCheckedOut(att);
      });
      if (foundInHistoryOut) return true;
    }

    return false;
  }, [activeSession, sessionDetail, sessionAttendance, attendanceHistory, checkedOutSessions, isEmployee, employeeHasCheckedOut, employeeCheckedOutDates, todayIso, checkedOutParam]);

  // Sinkronisasi otomatis ke state & localStorage jika terdeteksi sudah check-in di server
  useEffect(() => {
    if (isEmployee) {
      if (isCheckedIn) {
        setEmployeeCheckedInDates((prev) => {
          if (!prev.has(todayIso)) {
            const next = new Set(prev).add(todayIso);
            try {
              localStorage.setItem("ssb_employee_checked_in", JSON.stringify(Array.from(next)));
            } catch {}
            return next;
          }
          return prev;
        });
      }
      return;
    }
    if (isCheckedIn && activeSession?.id) {
      const sid = String(activeSession.id);
      setCheckedInSessions((prev) => {
        if (!prev.has(sid)) {
          const next = new Set(prev).add(sid);
          try {
            localStorage.setItem("ssb_coach_checked_in_sessions", JSON.stringify(Array.from(next)));
          } catch {}
          return next;
        }
        return prev;
      });
    }
  }, [isCheckedIn, activeSession?.id, isEmployee, todayIso]);

  // Sinkronisasi otomatis ke state & localStorage jika terdeteksi sudah check-out di server
  useEffect(() => {
    if (isEmployee) {
      if (isCheckedOut) {
        setEmployeeCheckedOutDates((prev) => {
          if (!prev.has(todayIso)) {
            const next = new Set(prev).add(todayIso);
            try {
              localStorage.setItem("ssb_employee_checked_out", JSON.stringify(Array.from(next)));
            } catch {}
            return next;
          }
          return prev;
        });
      }
      return;
    }
    if (isCheckedOut && activeSession?.id) {
      const sid = String(activeSession.id);
      setCheckedOutSessions((prev) => {
        if (!prev.has(sid)) {
          const next = new Set(prev).add(sid);
          try {
            localStorage.setItem("ssb_coach_checked_out_sessions", JSON.stringify(Array.from(next)));
          } catch {}
          return next;
        }
        return prev;
      });
    }
  }, [isCheckedOut, activeSession?.id, isEmployee, todayIso]);

  // Navigasi Bulan Kalender
  const handlePrevMonth = () => {
    setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const calYear = calendarDate.getFullYear();
  const calMonth = calendarDate.getMonth();
  const monthTitle = calendarDate.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  // Kalkulasi offset hari Senin dan total hari dalam bulan
  const firstDayIndex = new Date(calYear, calMonth, 1).getDay(); // 0 = Min, 1 = Sen
  const mondayOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
  const totalDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const daysInMonth = Array.from({ length: totalDaysInMonth }, (_, i) => i + 1);

  const isCurrentMonthNow =
    time.getFullYear() === calYear && time.getMonth() === calMonth;
  const todayDate = isCurrentMonthNow ? time.getDate() : null;

  // Filter sesi untuk bulan yang sedang dilihat di kalender
  const sessionsThisMonth = useMemo(() => {
    return sessions.filter((s: any) => {
      if (!s.session_date) return false;
      const d = new Date(s.session_date);
      return d.getFullYear() === calYear && d.getMonth() === calMonth;
    });
  }, [sessions, calYear, calMonth]);

  const presentDays = useMemo(() => {
    const days: number[] = [];
    if (isEmployee) {
      employeeCheckedInDates.forEach((dStr) => {
        const d = new Date(dStr);
        if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
          const dayNum = d.getDate();
          if (!days.includes(dayNum)) days.push(dayNum);
        }
      });
      employeeHistoryList.forEach((att: any) => {
        const dateStr = att.date || att.session_date || att.attendance_date || (att.created_at ? att.created_at.slice(0, 10) : "");
        if (dateStr) {
          const d = new Date(dateStr);
          if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
            const dayNum = d.getDate();
            if (!days.includes(dayNum)) days.push(dayNum);
          }
        }
      });
      return days;
    }

    sessionsThisMonth.forEach((s: any) => {
      const d = new Date(s.session_date);
      const dayNum = d.getDate();
      const sid = String(s.id);
      const isAttPresent =
        checkItemPresent(s) ||
        s.checked_in_at ||
        s.coach_checked_in_at ||
        s.checked_out_at ||
        s.coach_checked_out_at ||
        s.attendance_status === "present" ||
        s.attendance_status === "completed" ||
        s.status === "completed" ||
        checkedInSessions.has(sid) ||
        checkedOutSessions.has(sid) ||
        (Array.isArray(attendanceHistory) &&
          attendanceHistory.some((att: any) => {
            const attSid = String(att.session_id || att.schedule_id || att.id || "");
            const attDate = att.session_date || att.date || (att.created_at ? att.created_at.slice(0, 10) : "");
            const sessionDate = s.session_date ? s.session_date.slice(0, 10) : "";
            const matchSession = attSid === sid || (Boolean(attDate) && Boolean(sessionDate) && attDate === sessionDate);
            return matchSession && checkItemPresent(att);
          }));

      if (isAttPresent) {
        if (!days.includes(dayNum)) days.push(dayNum);
      }
    });
    return days;
  }, [sessionsThisMonth, checkedInSessions, checkedOutSessions, attendanceHistory, isEmployee, employeeCheckedInDates, employeeHistoryList, calYear, calMonth]);

  const scheduledDays = useMemo(() => {
    const days: number[] = [];
    if (isEmployee) {
      return days;
    }
    sessionsThisMonth.forEach((s: any) => {
      const d = new Date(s.session_date);
      const dayNum = d.getDate();
      if (!days.includes(dayNum)) days.push(dayNum);
    });
    return days;
  }, [sessionsThisMonth, isEmployee]);

  const handleStartAttendance = () => {
    if (isEmployee) {
      router.push("/pelatih/absen-masuk/kamera?type=check-in");
    } else if (activeSession?.id) {
      router.push(`/pelatih/absen-masuk/kamera?sessionId=${activeSession.id}&type=check-in`);
    } else {
      router.push("/pelatih/absen-masuk/kamera?type=check-in");
    }
  };

  const handleCheckOut = async () => {
    if (!isEmployee && !activeSession?.id) {
      toast.error("Sesi latihan tidak ditemukan");
      return;
    }

    const sid = activeSession?.id ? String(activeSession.id) : null;
    setIsCheckingOut(true);
    const toastId = toast.loading("Memproses tutup absensi...");

    try {
      // Dapatkan koordinat lokasi GPS jika tersedia
      let lat = -6.2088;
      let lng = 106.8456;
      if (typeof window !== "undefined" && "geolocation" in navigator) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 4000,
            });
          });
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        } catch (geoErr) {
          console.warn("GPS timeout/error saat checkout, gunakan fallback:", geoErr);
        }
      }

      const payload = {
        latitude: lat,
        longitude: lng,
        lat,
        lng,
        notes: isEmployee ? "Tutup Absensi Pegawai via PWA" : "Tutup Absensi Pelatih via PWA",
      };

      let res: any = null;

      if (isEmployee) {
        // Employee Attendance Check-Out: POST {{baseUrl}}{{apiBasePath}}/pwa/employee/attendance/check-out
        res = await employeeCheckOutMutation.mutateAsync(payload);

        setEmployeeCheckedOutDates((prev) => {
          const next = new Set(prev).add(todayIso);
          try {
            localStorage.setItem("ssb_employee_checked_out", JSON.stringify(Array.from(next)));
          } catch {}
          return next;
        });

        refetchEmployeeToday();
        refetchEmployeeHistory();

        toast.success(res?.message || "Tutup Absensi Berhasil!", {
          id: toastId,
          description: "Presensi pegawai hari ini telah selesai ditutup.",
          duration: 4000,
        });
      } else if (sid) {
        try {
          res = await checkOutMutation.mutateAsync({
            sessionId: sid,
            payload,
          });
        } catch (checkOutErr) {
          console.warn("Check-out API warning:", checkOutErr);
        }

        // Pastikan status absensi sesi juga ditutup
        try {
          await schedulesService.closeAttendance(sid);
        } catch (closeErr) {
          console.warn("Close attendance fallback warning:", closeErr);
        }

        setCheckedOutSessions((prev) => {
          const next = new Set(prev).add(sid);
          try {
            localStorage.setItem("ssb_coach_checked_out_sessions", JSON.stringify(Array.from(next)));
          } catch {}
          return next;
        });

        toast.success(res?.message || "Tutup Absensi Berhasil!", {
          id: toastId,
          description: "Presensi sesi latihan hari ini telah selesai ditutup.",
          duration: 4000,
        });
      }
    } catch (error: any) {
      const msg = error?.message || "Gagal menutup absensi. Silakan coba lagi.";
      console.error("[Check-out Error]:", msg);

      // Jika server mewajibkan selfie (misal validasi 422 "Selfie wajib diunggah"), arahkan ke kamera check-out
      if (/selfie|foto|photo|image|kamera/i.test(msg)) {
        toast.info("Tutup absensi membutuhkan foto selfie", {
          id: toastId,
          description: "Membuka kamera untuk verifikasi selfie tutup absensi...",
          duration: 3000,
        });
        if (isEmployee) {
          router.push("/pelatih/absen-masuk/kamera?type=check-out");
        } else {
          router.push(`/pelatih/absen-masuk/kamera?sessionId=${activeSession?.id}&type=check-out`);
        }
      } else {
        toast.error("Gagal Tutup Absensi", {
          id: toastId,
          description: msg,
          duration: 5000,
        });
      }
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-28 font-sans select-none">
      {/* HEADER ARCHED */}
      <div className="relative bg-gradient-to-b from-blue-700 via-blue-600 to-sky-500 pt-7 px-5 pb-10 text-white rounded-b-[40px] shadow-lg overflow-hidden">
        {/* Dekorasi Background */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-blue-400/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center mb-6">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-white transition-all shadow-sm border border-white/10 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="ml-4 text-lg font-bold tracking-tight">
            {isEmployee ? "Absensi Pegawai" : (t("coach_attendance_title") || "Absensi Guru")}
          </h1>
        </div>

        <div className="relative z-10 flex flex-col items-center justify-center mt-2">
          <span className="text-blue-100 text-xs font-semibold uppercase tracking-wider mb-2">
            {t("coach_attendance_current_time") || "Waktu Saat Ini"}
          </span>
          <div className="flex items-center space-x-3 mb-4">
            <Clock className="w-8 h-8 text-sky-200" />
            <span className="text-5xl font-black tracking-tighter drop-shadow-md">
              {formattedTime}
            </span>
          </div>
          <div className="bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/20 text-sm font-medium">
            {formattedDate}
          </div>
        </div>
      </div>

      <div className="p-5 max-w-md mx-auto w-full -mt-6 relative z-20 space-y-5">
        {/* MAIN ACTION CARD */}
        <div className="bg-white rounded-[28px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.06)] border border-slate-100 flex flex-col items-center text-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-sky-50 to-white opacity-50" />

          {/* Status Header */}
          <div className="relative z-10 w-full flex justify-between items-center mb-5 px-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
              {t("coach_attendance_status_today")}
            </span>
            {isCheckedOut ? (
              <span className="bg-blue-50 text-blue-600 text-[10px] font-bold px-3 py-1 rounded-full border border-blue-200 flex items-center shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-blue-600" />
                Selesai Check-Out
              </span>
            ) : isCheckedIn ? (
              <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-3 py-1 rounded-full border border-emerald-200 flex items-center shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                Sudah Check-In
              </span>
            ) : (
              <span className="bg-rose-50 text-rose-500 text-[10px] font-bold px-3 py-1 rounded-full border border-rose-100 flex items-center shadow-xs">
                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse mr-1.5"></span>
                {t("coach_attendance_not_checked_in") || "Belum Absen"}
              </span>
            )}
          </div>

          {/* Selected Session Info if available */}
          {isLoadingSessions ? (
            <div className="relative z-10 w-full mb-4 py-2 flex items-center justify-center space-x-2 text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
              <span>Memuat sesi latihan...</span>
            </div>
          ) : isEmployee ? (
            <div className="relative z-10 w-full mb-5 p-3.5 rounded-2xl bg-slate-50/90 border border-slate-100 text-left">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-sky-700 bg-sky-100/70 px-2 py-0.5 rounded-md">
                  Presensi Kerja Pegawai
                </span>
                <span className="text-[11px] font-semibold text-slate-600 flex items-center">
                  <Clock className="w-3 h-3 mr-1 text-slate-400" />
                  {employeeTodayData?.check_in_at || employeeTodayData?.checked_in_at
                    ? `${(employeeTodayData.check_in_at || employeeTodayData.checked_in_at).slice(11, 16) || (employeeTodayData.check_in_at || employeeTodayData.checked_in_at).slice(0, 5)} - ${employeeTodayData.check_out_at || employeeTodayData.checked_out_at ? ((employeeTodayData.check_out_at || employeeTodayData.checked_out_at).slice(11, 16) || (employeeTodayData.check_out_at || employeeTodayData.checked_out_at).slice(0, 5)) : "Sekarang"}`
                    : "08:00 - 17:00"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center truncate max-w-[220px]">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500 shrink-0" />
                  <span className="truncate">Kantor SSB Binna Banua</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  {formattedDate.split(",")[0]}
                </span>
              </div>
            </div>
          ) : activeSession ? (
            <div className="relative z-10 w-full mb-5 p-3 rounded-2xl bg-slate-50/90 border border-slate-100 text-left">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-sky-700 bg-sky-100/70 px-2 py-0.5 rounded-md">
                  {activeSession.training_focus || activeSession.title || "Sesi Latihan"}
                </span>
                {activeSession.start_time && (
                  <span className="text-[11px] font-semibold text-slate-600 flex items-center">
                    <Clock className="w-3 h-3 mr-1 text-slate-400" />
                    {activeSession.start_time.slice(0, 5)} - {activeSession.end_time?.slice(0, 5) || "Selesai"}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center truncate max-w-[200px]">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500 shrink-0" />
                  <span className="truncate">{activeSession.location || "Lapangan SSB"}</span>
                </span>
                {activeSession.session_date && (
                  <span className="text-[10px] text-slate-400">
                    {new Date(activeSession.session_date).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                )}
              </div>

              {/* Jika pelatih memiliki beberapa sesi hari ini, sediakan selector */}
              {todaySessions.length > 1 && (
                <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center space-x-1.5 overflow-x-auto">
                  <span className="text-[10px] font-bold text-slate-400 uppercase mr-1 shrink-0">Pilih Sesi:</span>
                  {todaySessions.map((s: any, idx: number) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedSessionId(String(s.id))}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-all shrink-0 cursor-pointer ${
                        String(activeSession?.id) === String(s.id)
                          ? "bg-sky-500 text-white border-sky-600"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Sesi #{idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="relative z-10 w-full mb-4 p-3 rounded-2xl bg-amber-50/80 border border-amber-100 text-left flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700">
                Tidak ada sesi latihan terdaftar hari ini. Absensi tetap dapat dilakukan saat sesi dibuka.
              </p>
            </div>
          )}

          {/* Dynamic Card Illustration & Title */}
          <div className="relative z-10 mb-5">
            {isCheckedOut ? (
              <>
                <div className="w-20 h-20 bg-blue-50 rounded-3xl flex items-center justify-center shadow-inner border border-blue-100 mb-4 mx-auto">
                  <CheckCircle2 className="w-10 h-10 text-blue-600" />
                </div>
                <h2 className="text-lg font-black text-slate-800 mb-2">
                  Presensi Selesai
                </h2>
                <p className="text-xs text-slate-500 px-4 leading-relaxed">
                  {isEmployee
                    ? "Anda telah menyelesaikan absensi masuk dan check-out untuk hari ini. Terima kasih atas dedikasi Anda bekerja!"
                    : "Anda telah menyelesaikan absensi masuk dan check-out untuk sesi latihan ini. Terima kasih atas dedikasi Anda melatih!"}
                </p>
              </>
            ) : isCheckedIn ? (
              <>
                <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center shadow-inner border border-rose-100 mb-4 mx-auto">
                  <LogOut className="w-10 h-10 text-rose-500" />
                </div>
                <h2 className="text-lg font-black text-slate-800 mb-2">
                  {t("coach_attendance_close") || "Tutup Absensi"}
                </h2>
                <p className="text-xs text-slate-500 px-4 leading-relaxed">
                  {isEmployee
                    ? "Absensi masuk Anda telah tercatat. Setelah jam kerja/tugas selesai, silakan tekan Tutup Absensi untuk menyelesaikan presensi hari ini."
                    : "Absensi masuk Anda telah tercatat. Setelah sesi latihan selesai, silakan tekan Tutup Absensi untuk menyelesaikan presensi hari ini."}
                </p>
              </>
            ) : (
              <>
                <div className="w-20 h-20 bg-sky-50 rounded-3xl flex items-center justify-center shadow-inner border border-sky-100 mb-4 rotate-3 group-hover:rotate-0 transition-transform duration-300 mx-auto">
                  <Camera className="w-10 h-10 text-sky-500" />
                </div>
                <h2 className="text-lg font-black text-slate-800 mb-2">
                  {t("coach_attendance_selfie") || "Selfie Kehadiran"}
                </h2>
                <p className="text-xs text-slate-500 px-4 leading-relaxed">
                  {t("coach_attendance_location_note")}
                </p>
              </>
            )}
          </div>

          {/* Action Buttons */}
          {isCheckedOut ? (
            <div className="relative z-10 w-full py-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 font-bold flex items-center justify-center space-x-2 shadow-xs">
              <CheckCircle2 className="w-5 h-5 text-blue-600" />
              <span>{isEmployee ? "Presensi Hari Ini Telah Selesai Ditutup" : "Sesi Latihan Telah Selesai Ditutup"}</span>
            </div>
          ) : isCheckedIn ? (
            <div className="relative z-10 w-full space-y-2.5">
              <button
                type="button"
                onClick={handleCheckOut}
                disabled={isCheckingOut}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 hover:from-rose-700 hover:to-red-700 text-white font-bold shadow-[0_4px_15px_rgba(225,29,72,0.3)] hover:shadow-[0_6px_20px_rgba(225,29,72,0.4)] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-60"
              >
                {isCheckingOut ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Memproses Tutup Absensi...</span>
                  </>
                ) : (
                  <>
                    <LogOut className="w-5 h-5" />
                    <span>{t("coach_attendance_close") || "Tutup Absensi"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isEmployee) {
                    router.push("/pelatih/absen-masuk/kamera?type=check-out");
                  } else {
                    router.push(`/pelatih/absen-masuk/kamera?sessionId=${activeSession?.id}&type=check-out`);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-800 border border-slate-200 text-xs font-semibold transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-2xs"
              >
                <Camera className="w-3.5 h-3.5 text-slate-400" />
                <span>Selfie Tutup Absensi dengan Kamera</span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleStartAttendance}
              className="relative z-10 w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-sky-500 text-white font-bold shadow-[0_4px_15px_rgba(2,132,199,0.3)] hover:shadow-[0_6px_20px_rgba(2,132,199,0.4)] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>{t("coach_attendance_start")}</span>
            </button>
          )}
        </div>

        {/* SUMMARY CARD - KALENDER LENGKAP DENGAN FORMAT 7 HARI & NAVIGASI BULAN */}
        <div className="bg-white rounded-[28px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-slate-100">
          {/* Header Kalender dengan Navigasi Bulan */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <CalendarDays className="w-4 h-4 text-sky-500" />
              <h3 className="text-sm font-bold text-slate-800 tracking-tight">
                {t("coach_attendance_summary") || "Ringkasan Bulan Ini"}
              </h3>
            </div>

            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
                aria-label="Bulan Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-700 tracking-tight capitalize min-w-[110px] text-center">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all cursor-pointer"
                aria-label="Bulan Berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Hari dalam Seminggu (Sen - Min) */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-400 uppercase pb-2">
            <span>Sen</span>
            <span>Sel</span>
            <span>Rab</span>
            <span>Kam</span>
            <span>Jum</span>
            <span className="text-rose-400">Sab</span>
            <span className="text-rose-400">Min</span>
          </div>

          {/* Grid Angka Tanggal (7 Kolom dengan Offset Hari) */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {/* Slot Kosong Offset Hari Senin */}
            {Array.from({ length: mondayOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-9 w-full pointer-events-none" />
            ))}

            {daysInMonth.map((day) => {
              const isPresent = presentDays.includes(day);
              const isScheduled = scheduledDays.includes(day);
              const isToday = day === todayDate;

              const daySessions = sessionsThisMonth.filter((s: any) => {
                const d = new Date(s.session_date);
                return d.getDate() === day;
              });
              const hasSession = daySessions.length > 0;
              const isSelected =
                activeSession &&
                new Date(activeSession.session_date).getDate() === day &&
                isCurrentMonthNow;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    if (hasSession) {
                      setSelectedSessionId(String(daySessions[0].id));
                    }
                  }}
                  className={`h-9 w-full rounded-xl text-xs font-semibold flex flex-col items-center justify-center relative transition-all ${
                    hasSession ? "cursor-pointer" : "cursor-default"
                  } ${
                    isToday
                      ? "bg-sky-500 text-white font-bold shadow-xs ring-2 ring-sky-200 scale-105 z-10"
                      : isSelected
                      ? "bg-slate-900 text-white font-bold shadow-xs scale-105 z-10"
                      : isPresent
                      ? "bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 hover:bg-emerald-100"
                      : hasSession
                      ? "bg-sky-50 text-sky-700 font-bold border border-sky-100 hover:bg-sky-100"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span>{day}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      isToday
                        ? "bg-white"
                        : isPresent
                        ? "bg-emerald-500"
                        : isScheduled
                        ? "bg-sky-500"
                        : "bg-transparent"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Legend Status di Bagian Bawah */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-500">
            <div className="flex items-center space-x-1.5 text-emerald-600 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>
                {t("coach_attendance_present") || "Hadir"} ({presentDays.length})
              </span>
            </div>
            <div className="flex items-center space-x-1.5 text-sky-600 font-semibold">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              <span>Sesi ({scheduledDays.length})</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-400">
              <span className="w-2 h-2 rounded-full bg-slate-300" />
              <span>{t("coach_attendance_holiday") || "Libur"}</span>
            </div>
          </div>
        </div>
      </div>


    </div>
  );
}

export default function CoachAttendanceDashboard() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-sky-500" />
        </div>
      }
    >
      <CoachAttendanceDashboardContent />
    </Suspense>
  );
}
