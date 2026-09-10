"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { 
  Bell, 
  ClipboardCheck, 
  FileText, 
  AlertTriangle, 
  Users, 
  CalendarDays, 
  Megaphone, 
  BookOpen, 
  TrendingUp, 
  MapPin, 
  BarChart3, 
  Calendar, 
  ArrowLeft, 
  ChevronRight, 
  BadgeCheck, 
  ShieldCheck, 
  Pencil,
  Loader2
} from "lucide-react";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { toast } from "sonner";
import {
  useCoachProfile,
  useStaffOrCoachProfile,
  useCoachStudentLeaves,
  formatCoachTeams,
  formatKelompokUsia,
} from "@/lib/api/coach/use-coach";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { useTranslation } from "@/store/i18n-store";

export default function TeacherDashboardPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user);
  const { t } = useTranslation();

  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const isAdmin = isStaff;

  const { data: coachProfileData } = useCoachProfile();
  const { data: staffProfileData } = useStaffOrCoachProfile();
  const profile = (isStaff ? (staffProfileData || coachProfileData) : (coachProfileData || staffProfileData)) as Record<string, any> | undefined;

  const isEmail = (val?: string) => typeof val === "string" && val.includes("@");

  // Ambil field full_name secara spesifik untuk coach dan employee
  const resolvedFullName = !isStaff
    ? (!isEmail((user?.profiles?.coach as any)?.full_name) && (user?.profiles?.coach as any)?.full_name ? (user?.profiles?.coach as any).full_name : null) ||
      (!isEmail((user?.profiles?.coach as any)?.name) && (user?.profiles?.coach as any)?.name ? (user?.profiles?.coach as any).name : null) ||
      (!isEmail((user?.profiles?.coach as any)?.coach_name) && (user?.profiles?.coach as any)?.coach_name ? (user?.profiles?.coach as any).coach_name : null) ||
      (!isEmail(profile?.full_name) && profile?.full_name ? profile.full_name : null) ||
      (!isEmail(profile?.name) && profile?.name ? profile.name : null) ||
      (!isEmail(profile?.coach?.full_name) && profile?.coach?.full_name ? profile.coach.full_name : null) ||
      (!isEmail(profile?.coach?.name) && profile?.coach?.name ? profile.coach.name : null) ||
      (!isEmail(user?.name) && user?.name ? user.name : null) ||
      (!isEmail((user?.profiles?.coach as any)?.employee?.full_name) && (user?.profiles?.coach as any)?.employee?.full_name ? (user?.profiles?.coach as any).employee.full_name : null) ||
      (!isEmail(profile?.employee?.full_name) && profile?.employee?.full_name ? profile.employee.full_name : null)
    : (!isEmail(profile?.full_name) && profile?.full_name ? profile.full_name : null) ||
      (!isEmail(profile?.employee?.full_name) && profile?.employee?.full_name ? profile.employee.full_name : null) ||
      (!isEmail((user?.profiles?.employee as any)?.full_name) && (user?.profiles?.employee as any)?.full_name ? (user?.profiles?.employee as any).full_name : null) ||
      (!isEmail(profile?.name) && profile?.name ? profile.name : null) ||
      (!isEmail(user?.name) && user?.name ? user.name : null);

  const cleanFallback = (str?: string) => {
    if (!str) return isStaff ? "Staff SSB" : "Pelatih SSB";
    if (isEmail(str)) {
      const prefix = str.split("@")[0];
      return prefix.replace(/[-_.]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    }
    return str;
  };

  const displayName = resolvedFullName || cleanFallback(user?.name || user?.email);

  const userName = displayName;

  // Kelompok Usia (KU) / Kelas yang dibina pelatih dari API profile (format langsung 'U', tanpa 'K')
  const coachAgeGroups = useMemo(() => {
    if (isStaff) return "Semua Tim & Kelas";

    // 1. Ambil dari relasi teams / squads / batches
    const rawTeams =
      profile?.teams ||
      profile?.squads ||
      profile?.batches ||
      (profile?.team ? [profile.team] : null) ||
      (profile?.squad ? [profile.squad] : null) ||
      (profile?.batch ? [profile.batch] : null);

    if (Array.isArray(rawTeams) && rawTeams.length > 0) {
      const formatted = formatCoachTeams(rawTeams);
      if (formatted !== "-") return formatted;
    }

    // 2. Ambil dari field kelompok_usia / age_groups / age_category jika ada
    if (profile?.kelompok_usia) return formatKelompokUsia(String(profile.kelompok_usia));
    if (profile?.age_groups) return formatKelompokUsia(String(profile.age_groups));
    if (profile?.age_category) return formatKelompokUsia(String(profile.age_category));
    if (profile?.kelas) return formatKelompokUsia(String(profile.kelas));

    return "-";
  }, [profile, isStaff]);

  // Ambil badge spesifik dari data profil coach di field "teams": [{ name, age_class: { name } }]
  const coachTeamBadges = useMemo(() => {
    const rawTeams = (profile?.teams || (user as any)?.teams || profile?.coach?.teams || []) as any[];
    if (!Array.isArray(rawTeams) || rawTeams.length === 0) return [];

    const badges: string[] = [];
    rawTeams.forEach((team) => {
      const teamName = team?.name ? String(team.name).trim() : "";
      const ageClassName =
        typeof team?.age_class === "object"
          ? team?.age_class?.name ? String(team.age_class.name).trim() : ""
          : typeof team?.age_class === "string"
          ? String(team.age_class).trim()
          : "";

      const formattedAge = ageClassName ? formatKelompokUsia(ageClassName) : "";
      const formattedTeam = teamName ? formatKelompokUsia(teamName) : "";

      if (formattedTeam && formattedAge) {
        if (formattedTeam.toLowerCase() === formattedAge.toLowerCase()) {
          badges.push(formattedAge);
        } else {
          badges.push(formattedTeam);
          badges.push(formattedAge);
        }
      } else if (formattedTeam) {
        badges.push(formattedTeam);
      } else if (formattedAge) {
        badges.push(formattedAge);
      }
    });

    return Array.from(new Set(badges.filter(Boolean)));
  }, [profile, user]);

  // State untuk melihat detail materi latihan
  const [selectedMateriSchedule, setSelectedMateriSchedule] = useState<any | null>(null);

  // Ambil detail materi untuk sesi yang dipilih
  const { data: materialDetail, isLoading: isMaterialLoading } = useSessionMaterial(
    selectedMateriSchedule?.id
  );

  // Ambil jadwal mulai dari hari ini ke depan (berikan date_to agar lolos validasi backend)
  const today = new Date();
  const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const future = new Date();
  future.setDate(today.getDate() + 30);
  const futureDate = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}`;
  
  const { data: rawSchedules = [], isLoading: isSchedulesLoading } = useCoachSchedules({
    date_from: todayDate,
    date_to: futureDate,
    sort: "session_date" // Sort Ascending agar yang terdekat ada di index 0
  });

  // Cari tanggal terdekat (hari berjalan ATAU hari mendatang terdekat)
  const closestDate = rawSchedules.length > 0 ? rawSchedules[0].session_date : null;
  
  // Filter jadwal agar hanya menampilkan jadwal di tanggal terdekat tersebut
  const schedules = closestDate 
    ? (rawSchedules as any[]).filter(sch => sch.session_date === closestDate) 
    : [];

  // Ambil data izin siswa untuk dashboard
  const { data: rawStudentLeaves, isLoading: isStudentLeavesLoading } = useCoachStudentLeaves();

  const studentLeaves = useMemo(() => {
    if (!rawStudentLeaves) return [];
    const list = Array.isArray(rawStudentLeaves)
      ? rawStudentLeaves
      : Array.isArray((rawStudentLeaves as any)?.data)
      ? (rawStudentLeaves as any).data
      : [];
    return list;
  }, [rawStudentLeaves]);

  const pendingLeavesCount = useMemo(() => {
    return studentLeaves.filter((l: any) => {
      const s = String(l.status || "").toLowerCase().trim();
      return !["approved", "disetujui", "accepted", "rejected", "ditolak"].includes(s);
    }).length;
  }, [studentLeaves]);

  // Teks judul untuk UI
  const isToday = closestDate === todayDate;
  const scheduleTitle = isToday ? t("dash_today_schedule") : closestDate ? `${t("coach_dash_schedule_title")} (${new Date(closestDate).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'})})` : t("coach_dash_schedule_title");

  // Jika sedang membuka detail materi latihan, tampilkan view detail
  if (selectedMateriSchedule) {
    const sDate = selectedMateriSchedule.session_date ? new Date(selectedMateriSchedule.session_date) : new Date();
    const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const dayName = dayNames[sDate.getDay()];
    const fullDate = `${sDate.getDate()} ${monthNames[sDate.getMonth()]} ${sDate.getFullYear()}`;
    const sessionTime = selectedMateriSchedule.start_time
      ? `${selectedMateriSchedule.start_time.substring(0, 5)} - ${(selectedMateriSchedule.end_time || "").substring(0, 5)} WITA`
      : "16:00 - 18:00 WITA";

    return (
      <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
        {/* HEADER MODAL MATERI */}
        <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100 px-5 py-3.5 flex items-center justify-between shadow-2xs">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSelectedMateriSchedule(null)}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">
                {t("student_schedule_detail_title")}
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">
                {selectedMateriSchedule.notes || "Detail Kurikulum Sesi"}
              </p>
            </div>
          </div>
        </div>

        {/* DETAIL CONTENT (UI PERSIS DENGAN SISWA) */}
        <MateriDetailView
          session={{
            id: selectedMateriSchedule.id,
            materi: selectedMateriSchedule.notes || "Materi Latihan Reguler",
            dayName,
            fullDate,
            time: sessionTime,
            location: selectedMateriSchedule.location || "Lapangan Utama SSB Binna Banua",
            coach: selectedMateriSchedule.coach?.name || userName,
            ku: selectedMateriSchedule.batch?.name || "KU-15 / KU-17",
          }}
          material={materialDetail}
          isLoading={isMaterialLoading}
        />

        <MobileDock />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* 1. HEADER (Deep Royal Blue - Sesuai Screenshot Resmi) */}
      <div className="relative bg-[#1546a0] rounded-b-[36px] px-6 pt-9 pb-11 overflow-hidden shadow-lg border-b border-blue-900/40">
        {/* Dekorasi Background Glow Halus */}
        <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute top-16 -left-12 w-44 h-44 bg-blue-400/15 rounded-full blur-xl pointer-events-none" />

        {/* Baris Atas: Avatar + Greeting + Lonceng */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center space-x-3.5 min-w-0">
            {/* Avatar Bulat dengan Border Putih */}
            <div className="relative w-14 h-14 rounded-full border-2 border-white/80 p-0.5 shadow-md flex-shrink-0 bg-white/10">
              <div className="w-full h-full rounded-full overflow-hidden bg-slate-200">
                <img 
                  src={resolveAvatarUrl(profile?.photo_url || profile?.avatar_url || user?.avatar_url)} 
                  alt={isStaff ? "Avatar Admin" : "Avatar Pelatih"} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/agim.png";
                  }}
                />
              </div>
            </div>
            {/* Greeting Text */}
            <div className="min-w-0 flex-1">
              <p className="text-blue-100 text-xs font-medium mb-0.5">{t("coach_dash_morning")}</p>
              <h1 className="text-white text-lg sm:text-xl font-extrabold tracking-tight truncate drop-shadow-xs">
                {isStaff 
                  ? (displayName.toLowerCase().startsWith('staff') ? displayName : `Staff ${displayName}`)
                  : (displayName.toLowerCase().startsWith('coach') ? displayName : `Coach ${displayName}`)}
              </h1>
            </div>
          </div>

          {/* Lonceng Notifikasi */}
          <div className="relative flex-shrink-0 ml-2">
            <button 
              onClick={() => router.push("/pelatih/notifikasi")}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center border border-white/20 text-white transition-all cursor-pointer shadow-xs"
              aria-label="Notifikasi"
            >
              <Bell className="w-5 h-5" />
            </button>
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-[#1546a0] flex items-center justify-center text-[8px] font-black text-white shadow-xs">
              3
            </span>
          </div>
        </div>

        {/* Floating Role Card */}
        <div className="mt-5 relative z-10">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col shadow-inner">
            <div className="flex items-center text-blue-100 text-xs font-medium space-x-2 mb-2">
              <BookOpen className="w-4 h-4 text-blue-200" />
              <span>{isStaff ? "Bidang Operasional" : (coachTeamBadges.length > 0 ? "Tim & Kelas Binaan" : t("coach_dash_spec"))}</span>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {isStaff ? (
                <>
                  <span className="bg-blue-600/70 px-3.5 py-1 rounded-full text-xs font-bold text-white border border-blue-400/40 shadow-xs">
                    Manajemen
                  </span>
                  <span className="bg-blue-600/70 px-3.5 py-1 rounded-full text-xs font-bold text-white border border-blue-400/40 shadow-xs">
                    Operasional
                  </span>
                </>
              ) : coachTeamBadges.length > 0 ? (
                coachTeamBadges.map((badge, idx) => (
                  <span
                    key={idx}
                    className="bg-blue-600/70 px-3.5 py-1 rounded-full text-xs font-bold text-white border border-blue-400/40 shadow-xs"
                  >
                    {badge}
                  </span>
                ))
              ) : (
                <>
                  <span className="bg-blue-600/70 px-3.5 py-1 rounded-full text-xs font-bold text-white border border-blue-400/40 shadow-xs">
                    {profile?.license || profile?.lisensi || t("coach_dash_tactical")}
                  </span>
                  <span className="bg-blue-600/70 px-3.5 py-1 rounded-full text-xs font-bold text-white border border-blue-400/40 shadow-xs">
                    {profile?.specialization || profile?.spesialisasi || t("coach_dash_physical")}
                  </span>
                </>
              )}
            </div>
            <div className="flex justify-between items-center pt-2.5 border-t border-white/15">
              <span className="text-[10px] text-blue-200 uppercase font-bold tracking-wider">
                {isStaff ? "AKSES STAFF" : (t("coach_dash_headcoach") || "PELATIH TIM")}
              </span>
              <span className="text-white font-black text-sm tracking-tight">
                {coachAgeGroups}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* BODY CONTENT - Pulled up to overlap with header */}
      <div className="px-5 -mt-5 relative z-20 space-y-6">
        
        {/* 2. QUICK ACTIONS */}
        <div className="bg-white rounded-[24px] p-5 shadow-sm border border-slate-100">
          <h2 className="text-[13px] font-bold text-slate-800 mb-4">{t("coach_dash_quick")}</h2>
          <div className="grid grid-cols-4 gap-2">
            <button className="flex flex-col items-center group cursor-pointer" onClick={() => router.push("/pelatih/absensi")}>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 mb-2 group-hover:bg-blue-100 transition-colors">
                <ClipboardCheck className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-slate-600 text-center leading-tight max-w-[60px]">{t("coach_dash_attendance")}</span>
            </button>
            <button className="flex flex-col items-center group cursor-pointer" onClick={() => router.push("/pelatih/izin")}>
              <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-500 mb-2 group-hover:bg-orange-100 transition-colors relative">
                <FileText className="w-5 h-5" />
                {pendingLeavesCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-xs">
                    {pendingLeavesCount > 9 ? "9+" : pendingLeavesCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium text-slate-600 text-center leading-tight max-w-[60px]">{t("coach_dash_permit")}</span>
            </button>
            <button className="flex flex-col items-center group cursor-pointer" onClick={() => router.push("/pelatih/materi")}>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 mb-2 group-hover:bg-indigo-100 transition-colors">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-slate-600 text-center leading-tight max-w-[60px]">{t("coach_dash_material")}</span>
            </button>
            <button className="flex flex-col items-center group cursor-pointer" onClick={() => router.push("/pelatih/cidera")}>
              <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500 mb-2 group-hover:bg-rose-100 transition-colors">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-slate-600 text-center leading-tight max-w-[60px]">{t("coach_dash_injury")}</span>
            </button>
          </div>
        </div>

        {/* 3. BANNER */}
        <div className="rounded-[24px] overflow-hidden shadow-sm relative h-36 border border-slate-100">
          <img src="/poster1.jpg" alt="Banner Pelatih" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent flex flex-col justify-end p-4">
            <span className="bg-red-500/90 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full w-max mb-1.5 backdrop-blur-sm border border-red-400">
              {t("coach_dash_live")}
            </span>
            <p className="text-white text-sm font-semibold leading-snug">Persiapan Piala Gubernur KU-17</p>
          </div>
        </div>

        {/* 4. RINGKASAN HARI INI */}
        <div>
          <h2 className="text-sm font-bold text-slate-800 mb-3 px-1">{t("coach_dash_stats")}</h2>
          <div className="grid grid-cols-2 gap-3">
            {/* Total Skuad Card (Clean White) */}
            <div className="bg-white rounded-[24px] p-4 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-blue-300 transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center">
                  <Users className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex items-center space-x-1 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
                  <TrendingUp className="w-3 h-3 text-emerald-600" />
                  <span className="text-[9px] font-bold text-emerald-700">+2%</span>
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-3xl font-black text-slate-800 tracking-tight leading-none">32</h3>
                <p className="text-[11px] font-semibold text-slate-500 mt-1">{t("coach_dash_total_active")}</p>
              </div>
              <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-blue-500 to-transparent opacity-30" />
            </div>

            {/* Pemain Hadir Card (Tactical Dark) */}
            <div className="bg-slate-900 rounded-[24px] p-4 text-white border border-slate-800 shadow-md relative overflow-hidden">
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_#ffffff_1px,_transparent_1px)] bg-[length:12px_12px]" />
              
              <div className="relative z-10 flex justify-between items-start mb-2">
                <div className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10">
                  <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="bg-emerald-500/20 text-emerald-400 text-[9px] font-bold px-2 py-1 rounded-md border border-emerald-500/30">
                  {t("coach_dash_target")}: 80%
                </span>
              </div>
              <div className="relative z-10 mt-3 flex items-end justify-between">
                <div>
                  <h3 className="text-3xl font-black tracking-tight leading-none">27</h3>
                  <p className="text-[11px] font-medium text-slate-400 mt-1">{t("coach_dash_present")}</p>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-emerald-400">85%</span>
                </div>
              </div>
              <div className="relative z-10 w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-emerald-400 rounded-full" style={{ width: '85%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* 5. JADWAL MELATIH */}
        <div>
          <div className="flex items-center justify-between px-1 mb-3">
            <h2 className="text-sm font-bold text-slate-800">{scheduleTitle}</h2>
            <button
              onClick={() => router.push("/pelatih/jadwal")}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
            >
              {t("coach_dash_edit_schedule")}
            </button>
          </div>
          <div className="relative pl-5">
            {/* Garis vertikal timeline */}
            <div className="absolute left-[7px] top-2 bottom-4 w-0.5 bg-slate-200" />
            
            {isSchedulesLoading ? (
              <div className="text-center py-4 text-xs font-medium text-slate-500 animate-pulse">Memuat jadwal...</div>
            ) : schedules.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center border border-dashed border-slate-300 rounded-2xl bg-slate-50/50 mt-2 mb-4">
                <div className="w-12 h-12 bg-white shadow-sm text-slate-400 rounded-full flex items-center justify-center mb-3 border border-slate-100">
                  <Calendar className="w-5 h-5 text-slate-400" />
                </div>
                <span className="text-[13px] font-bold text-slate-700">{t("coach_dash_free_time")}</span>
                <span className="text-[11px] font-medium text-slate-500 mt-1 max-w-[220px]">
                  {t("coach_dash_free_time_desc")}
                </span>
                <button
                  type="button"
                  onClick={() => router.push("/pelatih/materi")}
                  className="mt-3.5 inline-flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-xs"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Lihat Kurikulum Materi</span>
                </button>
              </div>
            ) : (
              schedules.map((schedule: any, idx: number) => {
                const themes = [
                  { wrapper: "bg-blue-50", dot: "bg-blue-500", text: "text-blue-700", border: "border-blue-100" },
                  { wrapper: "bg-orange-50", dot: "bg-orange-500", text: "text-orange-700", border: "border-orange-100" },
                  { wrapper: "bg-emerald-50", dot: "bg-emerald-500", text: "text-emerald-700", border: "border-emerald-100" },
                ];
                const theme = themes[idx % themes.length];
                return (
                  <div key={schedule.id} className="relative bg-white rounded-2xl p-4 border border-slate-100 shadow-sm mb-4">
                    <div className={`absolute top-4 -left-[19px] w-4 h-4 ${theme.wrapper} rounded-full border-[3px] border-white flex items-center justify-center shadow-sm`}>
                      <div className={`w-1.5 h-1.5 ${theme.dot} rounded-full`} />
                    </div>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className={`inline-flex items-center justify-center ${theme.wrapper} ${theme.text} text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider mb-1.5 border ${theme.border}`}>
                          {schedule.batch?.name || "UMUM"}
                        </span>
                        <h3 className="text-[13px] font-bold text-slate-800 leading-tight">{schedule.notes || t("coach_dash_routine")}</h3>
                      </div>
                      <div className="bg-slate-50 border border-slate-100 px-2 py-1 rounded-lg text-center min-w-[50px]">
                        <span className="block text-[11px] font-extrabold text-slate-700">{schedule.start_time.substring(0, 5)}</span>
                        <span className="block text-[9px] font-medium text-slate-400">{schedule.end_time.substring(0, 5)}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center space-x-3 text-[10px] font-medium text-slate-500">
                      <div className="flex items-center">
                        <MapPin className="w-3 h-3 mr-1 text-slate-400" /> {schedule.location || t("coach_dash_tbd")}
                      </div>
                      <div className="flex items-center">
                        <Users className="w-3 h-3 mr-1 text-slate-400" /> 18 {t("coach_dash_players")}
                      </div>
                    </div>

                    {/* Tombol Lihat Detail Materi Latihan */}
                    <div className="mt-3 pt-2.5 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setSelectedMateriSchedule(schedule)}
                        className="w-full text-left flex items-center text-slate-700 font-semibold hover:text-blue-700 bg-blue-50/50 hover:bg-blue-50 border border-blue-100/80 rounded-xl p-2.5 transition-colors cursor-pointer group text-xs"
                      >
                        <BookOpen className="w-4 h-4 text-blue-500 mr-2 flex-shrink-0" />
                        <span className="flex-1 min-w-0">
                          Materi:{" "}
                          <strong className="text-blue-700 underline decoration-blue-300 underline-offset-2">
                            {schedule.notes || "Materi Latihan Reguler"}
                          </strong>
                        </span>
                        <span className="text-[11px] font-bold text-blue-600 mr-1 flex items-center gap-0.5">
                          Lihat detail
                          <ChevronRight className="w-3.5 h-3.5 text-blue-500" />
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 6. PERSETUJUAN IZIN */}
        <div>
          <div className="flex items-center justify-between px-1 mb-3">
            <h2 className="text-sm font-bold text-slate-800">{t("coach_dash_leave_history")}</h2>
            <button className="text-[11px] font-bold text-blue-600 hover:text-blue-800" onClick={() => router.push('/pelatih/izin')}>{t("dash_see_all")}</button>
          </div>
          <div className="space-y-3">
            {isStudentLeavesLoading ? (
              <div className="bg-white rounded-[24px] p-5 border border-slate-100 flex items-center justify-center space-x-2 text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                <span className="text-xs font-medium">Memuat pengajuan izin siswa...</span>
              </div>
            ) : studentLeaves.length > 0 ? (
              studentLeaves.slice(0, 2).map((item: any) => {
                const s = item.student || item.user || {};
                const name = s.user?.name || s.name || s.full_name || item.student_name || item.name || "Siswa";
                const sq = item.squad || s.squad || {};
                const squadName = sq.name || sq.nama || s.age_category || item.squad_name || item.ku || (item.squad_id ? `KU-${item.squad_id}` : "");
                const rawStatus = String(item.status || "").toLowerCase().trim();
                const isApproved = ["approved", "disetujui", "accepted"].includes(rawStatus);
                const isRejected = ["rejected", "ditolak", "declined"].includes(rawStatus);
                const isPending = !isApproved && !isRejected;

                let dateText = "";
                if (item.start_date && item.end_date) {
                  dateText = `${new Date(item.start_date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} - ${new Date(item.end_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
                } else if (item.date) {
                  dateText = String(item.date);
                } else if (item.created_at) {
                  dateText = new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
                }

                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-[24px] p-4 border shadow-sm relative cursor-pointer transition-all hover:shadow-md ${
                      isPending ? "border-amber-200" : isApproved ? "border-emerald-100" : "border-rose-100"
                    }`}
                    onClick={() => router.push('/pelatih/izin')}
                  >
                    <span
                      className={`absolute top-4 right-4 text-white text-[9px] font-bold px-2 py-1 rounded-md uppercase tracking-wider shadow-sm ${
                        isPending ? "bg-amber-500" : isApproved ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                    >
                      {isPending ? "Menunggu" : isApproved ? t("coach_dash_approved") || "Disetujui" : "Ditolak"}
                    </span>
                    <h3 className="text-[13px] font-bold text-slate-800 mb-1">
                      {name} {squadName ? `(${squadName})` : ""}
                    </h3>
                    <p className="text-[11px] text-slate-600 mb-2.5 pr-20 leading-relaxed line-clamp-2">
                      {item.reason || item.notes || item.keterangan || "Pengajuan izin tidak ada keterangan."}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400 flex items-center">
                      <CalendarDays className={`w-3 h-3 mr-1.5 ${isPending ? "text-amber-500" : isApproved ? "text-emerald-500" : "text-rose-500"}`} /> {dateText || "Hari ini"}
                    </p>
                  </div>
                );
              })
            ) : (
              <div
                className="bg-white rounded-[24px] p-5 border border-dashed border-slate-200 text-center cursor-pointer hover:border-blue-200 transition-all"
                onClick={() => router.push('/pelatih/izin')}
              >
                <FileText className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-slate-500">Belum ada riwayat izin siswa</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Ketuk untuk membuka pusat perizinan</p>
              </div>
            )}
          </div>
        </div>

        {/* 7. PENGUMUMAN TERBARU */}
        <div>
          <h2 className="text-sm font-bold text-slate-800 mb-3 px-1">{t("coach_dash_announcement")}</h2>
          <div 
            onClick={() => router.push('/pelatih/pengumuman/briefing-pelatih')}
            className="bg-white rounded-[24px] p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)] border border-slate-100 flex items-start space-x-3.5 mb-6 cursor-pointer hover:border-blue-200 hover:shadow-md transition-all group"
          >
            <div className="w-10 h-10 rounded-[14px] bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[12px] font-bold text-slate-800">{t("coach_dash_briefing_title")}</h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed pr-2">
                {t("coach_dash_briefing_desc")}
              </p>
              <p className="text-[9px] font-bold text-slate-400 mt-2.5 tracking-wide">29 APRIL 2026</p>
            </div>
          </div>
        </div>

      </div>

      {/* MOBILE DOCK (Fixed) */}
      <MobileDock />
    </div>
  );
}
