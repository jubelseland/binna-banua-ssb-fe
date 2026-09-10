"use client";

import React, { useState, useRef, useMemo } from "react";
import { toast } from "sonner";
import {
  User,
  Pencil,
  ShieldCheck,
  Award,
  Calendar,
  MapPin,
  Mail,
  Phone,
  CreditCard,
  Heart,
  Briefcase,
  Users,
  Sparkles,
  LogOut,
  ChevronRight,
  FileText,
  BadgeCheck,
  Globe,
  Camera,
} from "lucide-react";
import { useMe, useLogout } from "@/lib/auth/use-me";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import { resolveAvatarUrl } from "@/lib/auth/config";
import {
  useCoachProfile,
  useStaffOrCoachProfile,
  formatCoachTeams,
  formatKelompokUsia,
} from "@/lib/api/coach/use-coach";
import { coachService } from "@/lib/api/coach/coach.service";
import { employeeService } from "@/lib/api/employee/employee.service";
import { useQueryClient } from "@tanstack/react-query";
import {
  EditCoachProfileModal,
  type CoachProfileFormData,
} from "@/components/features/coach/edit-coach-profile-modal";

export default function TeacherAccountPage() {
  const queryClient = useQueryClient();
  const logout = useLogout();
  const { data: me } = useMe();
  const storedUser = usePwaUserStore((state) => state.user);
  const user = me ?? storedUser;
  const { t, lang, toggleLanguage } = useTranslation();

  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  // Query profil langsung dari API coach/me atau employee/me
  const { data: coachApiProfile, isLoading: isCoachLoading } = useCoachProfile();
  const { data: staffApiProfile, isLoading: isStaffLoading } = useStaffOrCoachProfile();
  const apiProfile = isStaff ? (staffApiProfile || coachApiProfile) : (coachApiProfile || staffApiProfile);
  const isProfileLoading = isStaff ? isStaffLoading : isCoachLoading;

  // State Edit Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // State Profile Overrides (hanya untuk sesi form edit aktif)
  const [editedProfile, setEditedProfile] = useState<Partial<CoachProfileFormData> | null>(null);

  // State Foto Profil & File Input
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 5 MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const result = reader.result as string;
      setPhotoPreview(result);
      toast.success("Foto profil berhasil diperbarui!");

      // Kirim upload foto ke API jika didukung
      try {
        const formData = new FormData();
        formData.append("photo", file);
        formData.append("avatar", file);
        if (isStaff) {
          await employeeService.uploadPhoto(file);
        } else {
          await coachService.updateProfile(formData);
        }
        queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
        queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
        queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      } catch (err) {
        console.warn("Upload foto ke backend:", err);
      }
    };
    reader.readAsDataURL(file);
  };

  // Menggabungkan data: API server adalah prioritas UTAMA
  const mergedProfile: Record<string, any> = useMemo(() => {
    return {
      ...(user?.profiles?.coach as Record<string, any> || {}),
      ...(user?.profiles?.employee as Record<string, any> || {}),
      ...((apiProfile as Record<string, any>) || {}),
      ...(editedProfile || {}),
    };
  }, [user, apiProfile, editedProfile]);

  const birthDateDisplay = useMemo(() => {
    const raw =
      mergedProfile?.birth_date ||
      mergedProfile?.birthdate ||
      mergedProfile?.date_of_birth ||
      mergedProfile?.dob ||
      mergedProfile?.tanggal_lahir ||
      mergedProfile?.tgl_lahir ||
      user?.profiles?.coach?.birth_date ||
      user?.profiles?.employee?.birth_date ||
      editedProfile?.birthDate ||
      "";
    if (!raw || raw === "-") return "-";
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    }
    return raw;
  }, [mergedProfile, user, editedProfile]);

  const ageDisplay = useMemo(() => {
    const raw =
      mergedProfile?.birth_date ||
      mergedProfile?.birthdate ||
      mergedProfile?.date_of_birth ||
      mergedProfile?.dob ||
      mergedProfile?.tanggal_lahir ||
      mergedProfile?.tgl_lahir ||
      user?.profiles?.coach?.birth_date ||
      user?.profiles?.employee?.birth_date ||
      editedProfile?.birthDate ||
      "";
    if (!raw || raw === "-") return "-";
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      const today = new Date();
      let age = today.getFullYear() - d.getFullYear();
      const m = today.getMonth() - d.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
      if (age >= 0 && age < 120) return `${age} tahun`;
    }
    return "-";
  }, [mergedProfile, user, editedProfile]);

  const handleSaveProfile = async (data: CoachProfileFormData) => {
    setEditedProfile(data);

    // Deteksi format gender yang sesuai (L/P, male/female, atau Laki-laki/Perempuan)
    const resolveGenderVal = (selected: string, existing?: string) => {
      const isFemale =
        selected === "Perempuan" ||
        selected === "female" ||
        selected === "P" ||
        selected?.toLowerCase() === "perempuan";

      const ex = (existing || "").toString().trim().toLowerCase();
      if (ex === "p" || ex === "l") {
        return isFemale ? "P" : "L";
      }
      if (ex === "female" || ex === "male") {
        return isFemale ? "female" : "male";
      }
      if (ex.includes("perempuan") || ex.includes("laki")) {
        return isFemale ? "Perempuan" : "Laki-laki";
      }
      // Jika form memilih Laki-laki/Perempuan langsung, kirimkan format yang dipilih jika backend Indonesia
      if (selected === "Laki-laki" || selected === "Perempuan") {
        return selected;
      }
      return isFemale ? "Perempuan" : "Laki-laki";
    };

    const genderVal = resolveGenderVal(data.gender, mergedProfile?.gender);

    const sanitizeVal = (val?: string) => {
      if (!val || val.trim() === "-" || val.trim() === "null" || val.trim() === "undefined") return "";
      return val.trim();
    };

    const normalizeReligion = (val?: string) => {
      const raw = (val || "").trim().toLowerCase();
      if (!raw || raw === "-") return "islam";
      if (raw.includes("kristen")) return "kristen";
      if (raw.includes("katolik")) return "katolik";
      if (raw.includes("hindu")) return "hindu";
      if (raw.includes("buddha") || raw.includes("budha")) return "buddha";
      if (raw.includes("konghucu") || raw.includes("khonghucu")) return "konghucu";
      if (raw.includes("islam")) return "islam";
      return raw;
    };

    const religionVal = normalizeReligion(data.religion);

    try {
      if (isStaff) {
        // Payload spesifik employee: full_name, phone, address, birth_place, birth_date, join_date, gender, religion
        const employeePayload = {
          full_name: sanitizeVal(data.fullName),
          phone: sanitizeVal(data.phone),
          address: sanitizeVal(data.address),
          birth_place: sanitizeVal(data.birthPlace),
          birth_date: sanitizeVal(data.birthDate),
          join_date: sanitizeVal(data.joinDate),
          gender: genderVal,
          religion: religionVal,
        };
        await employeeService.updateProfile(employeePayload);
      } else {
        const coachPayload = {
          name: data.fullName,
          full_name: data.fullName,
          nickname: data.nickname,
          phone: data.phone,
          email: data.email,
          gender: genderVal,
          birth_place: data.birthPlace,
          birth_date: data.birthDate,
          join_date: data.joinDate,
          religion: religionVal,
          nik: data.nik,
          address: data.address,
          license: data.license,
          specialization: data.specialization,
        };
        await coachService.updateProfile(coachPayload);
      }

      // Sync nama di store user
      const store = usePwaUserStore.getState();
      if (store.user && store.user.name !== data.fullName) {
        store.updateUser({ name: data.fullName });
      }

      queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });

      toast.success(isStaff ? "Profil pegawai berhasil disimpan!" : "Profil pelatih berhasil disimpan!");
    } catch (err: any) {
      const errorMsg = typeof err?.message === "string" ? err.message : "Gagal memperbarui profil.";
      console.warn("Update profile API warning:", errorMsg);
      toast.error(errorMsg);
    }
  };

  // Data Pelatih / Staf (Mengutamakan data API)
  const coachData = {
    fullName: (() => {
      const isEmail = (val?: string) => typeof val === "string" && val.includes("@");
      return (
        (!isEmail(mergedProfile?.full_name) && mergedProfile?.full_name ? mergedProfile.full_name : null) ||
        (!isEmail(mergedProfile?.employee?.full_name) && mergedProfile?.employee?.full_name ? mergedProfile.employee.full_name : null) ||
        (!isEmail(mergedProfile?.coach?.full_name) && mergedProfile?.coach?.full_name ? mergedProfile.coach.full_name : null) ||
        (!isEmail((user as any)?.full_name) && (user as any)?.full_name ? (user as any).full_name : null) ||
        (!isEmail((user?.profiles?.coach as any)?.full_name) && (user?.profiles?.coach as any)?.full_name ? (user?.profiles?.coach as any).full_name : null) ||
        (!isEmail((user?.profiles?.employee as any)?.full_name) && (user?.profiles?.employee as any)?.full_name ? (user?.profiles?.employee as any).full_name : null) ||
        mergedProfile?.full_name ||
        (!isEmail(mergedProfile?.name) && mergedProfile?.name ? mergedProfile.name : null) ||
        (!isEmail(user?.name) && user?.name ? user.name : null) ||
        (user?.name && isEmail(user.name) ? user.name.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : null) ||
        (isStaff ? "Staff SSB" : "Pelatih SSB")
      );
    })(),
    email:
      mergedProfile?.email ||
      user?.email ||
      "-",
    phone:
      mergedProfile?.phone ||
      mergedProfile?.no_hp ||
      mergedProfile?.telepon ||
      user?.profiles?.coach?.phone ||
      "-",
    joinDate: (() => {
      const raw =
        mergedProfile?.join_date ||
        mergedProfile?.joined_at ||
        mergedProfile?.hire_date ||
        mergedProfile?.hired_at ||
        mergedProfile?.start_date ||
        mergedProfile?.started_at ||
        mergedProfile?.tanggal_masuk ||
        mergedProfile?.tgl_masuk ||
        mergedProfile?.tanggal_bergabung ||
        mergedProfile?.tgl_bergabung ||
        mergedProfile?.created_at ||
        user?.profiles?.coach?.join_date ||
        user?.profiles?.employee?.join_date ||
        editedProfile?.joinDate ||
        "";
      if (!raw || raw === "-") return "-";
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
      }
      return raw;
    })(),
    kelas: (() => {
      const rawTeams =
        mergedProfile?.teams ||
        mergedProfile?.squads ||
        mergedProfile?.batches ||
        (mergedProfile?.team ? [mergedProfile.team] : null) ||
        (mergedProfile?.squad ? [mergedProfile.squad] : null) ||
        (mergedProfile?.batch ? [mergedProfile.batch] : null);

      if (Array.isArray(rawTeams) && rawTeams.length > 0) {
        const formatted = formatCoachTeams(rawTeams);
        if (formatted !== "-") return formatted;
      }
      if (mergedProfile?.kelompok_usia) return formatKelompokUsia(String(mergedProfile.kelompok_usia));
      if (mergedProfile?.age_groups) return formatKelompokUsia(String(mergedProfile.age_groups));
      if (mergedProfile?.age_category) return formatKelompokUsia(String(mergedProfile.age_category));
      if (mergedProfile?.kelas) return formatKelompokUsia(String(mergedProfile.kelas));
      return "-";
    })(),
    specialization:
      mergedProfile?.status === "inactive" || mergedProfile?.status === "Tidak Aktif"
        ? "Tidak Aktif"
        : "Aktif",
    nickname:
      mergedProfile?.nickname ||
      mergedProfile?.nama_panggilan ||
      (mergedProfile?.full_name
        ? mergedProfile.full_name.split(" ")[0]
        : (user?.name ? user.name.split(" ")[0] : "Coach")),
    ssbName: mergedProfile?.ssb_name || "SSB Binna Banua",
    griisId:
      mergedProfile?.employee_number ||
      mergedProfile?.griis_id ||
      mergedProfile?.id_pelatih ||
      mergedProfile?.nip ||
      "-",
    birthPlace:
      mergedProfile?.birth_place ||
      mergedProfile?.tempat_lahir ||
      "-",
    birthDate: birthDateDisplay,
    age: ageDisplay,
    gender:
      mergedProfile?.gender === "female" || mergedProfile?.gender === "P" || mergedProfile?.gender === "Perempuan"
        ? "Perempuan"
        : "Laki-laki",
    religion: (() => {
      const r = mergedProfile?.religion || mergedProfile?.agama;
      if (!r || r === "-") return "-";
      return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
    })(),
    nik:
      mergedProfile?.nik ||
      mergedProfile?.no_ktp ||
      "-",
    address:
      mergedProfile?.address ||
      mergedProfile?.alamat ||
      "-",
    license:
      mergedProfile?.license_number ||
      mergedProfile?.license ||
      mergedProfile?.lisensi ||
      "-",
  };

  const avatarSrc =
    photoPreview ||
    resolveAvatarUrl(
      mergedProfile?.photo_path ||
      mergedProfile?.photo_url ||
      mergedProfile?.avatar_url ||
      user?.avatar_url
    );

  const handleLogout = async () => {
    toast.success("Berhasil Keluar", {
      description: "Sesi dihapus. Dialihkan ke halaman login...",
      duration: 1200,
    });
    await logout();
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* VIBES EQUIVALENT TO DASHBOARD: SKY-BLUE GRADIENT HEADER WITH ARCHED CORNERS */}
      <div className="relative bg-gradient-to-b from-sky-500 via-sky-400 to-sky-300 pt-8 px-5 pb-8 text-white overflow-hidden rounded-b-[32px] shadow-[0_8px_24px_rgba(2,132,199,0.18)]">
        {/* Decorative Background Glowing Orbs */}
        <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 w-40 h-40 bg-blue-600/15 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Hidden File Input untuk Ganti Foto */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoChange}
          />

          {/* AVATAR PICTURE WITH HIGH-END GLOW & BADGE */}
          <div className="relative mb-3.5">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-sky-100 to-white p-1 shadow-[0_8px_25px_rgba(0,0,0,0.15)] flex items-center justify-center relative">
              <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center overflow-hidden">
                <img
                  src={avatarSrc}
                  alt="Foto Profil Pelatih"
                  className="w-full h-full object-cover select-none"
                />
              </div>
            </div>

            {/* Floating Edit Icon Badge */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white flex items-center justify-center shadow-lg border-2 border-white transition-all duration-150 cursor-pointer"
              title="Ubah Foto Profil"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center space-x-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight drop-shadow-sm">
              {coachData.fullName}
            </h1>
            <BadgeCheck className="w-6 h-6 text-sky-200 drop-shadow-sm fill-blue-600" />
          </div>

          <span className="text-xs font-semibold text-sky-100 tracking-wide mt-0.5 flex items-center space-x-1.5">
            <span className="inline-flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-200" />
              <span>{coachData.ssbName}</span>
            </span>
            <span>•</span>
            <span className="bg-sky-900/40 px-2 py-0.5 rounded text-[10px] text-yellow-300 border border-sky-400/30">
              {isStaff ? "Pegawai" : "Pelatih"}
            </span>
          </span>
        </div>
      </div>

      {/* CONTENT BODY - CLEAN CARD-BASED MODULAR LAYOUT */}
      <div className="p-5 max-w-md mx-auto w-full space-y-5">
        
        {/* KARTU 1: DATA KARIR PELATIH (Hanya untuk Pelatih, disembunyikan untuk Employee) */}
        {!isStaff && (
          <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100/80 shadow-xs flex-shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">
                    {t("coach_profile_career")}
                  </h3>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {t("coach_profile_accredited")}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                  {t("coach_profile_griis")}
                </span>
                <span className="font-extrabold text-slate-800 text-sm tracking-tight font-mono">
                  {coachData.griisId}
                </span>
              </div>
              <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                  {t("coach_profile_specialization") || "Pelatih Tim"}
                </span>
                <span className="font-extrabold text-slate-800 text-sm tracking-tight">
                  {coachData.kelas}
                </span>
              </div>
              <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                  {t("coach_profile_license")}
                </span>
                <span className="font-extrabold text-slate-800 text-xs">
                  {coachData.license}
                </span>
              </div>
              <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                  {t("coach_profile_join_date")}
                </span>
                <span className="font-extrabold text-slate-800 text-xs font-mono">
                  {coachData.joinDate}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* KARTU 2: BIODATA DAN DATA DIRI */}
        <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100/80 shadow-xs flex-shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight">
                  {t("profile_personal_bio")}
                </h3>
                <span className="text-[10px] font-semibold text-slate-400">
                  {t("profile_birth_info")}
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                setIsEditModalOpen(true);
              }}
              className="text-xs font-bold text-sky-500 hover:text-sky-700 flex items-center space-x-1 py-1 px-2.5 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 mr-1" />
              <span>{t("profile_edit")}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 text-xs">
            <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
                {t("profile_nickname")}
              </span>
              <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight truncate">
                {coachData.nickname}
              </span>
            </div>
            <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
                {t("profile_gender")}
              </span>
              <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
                {coachData.gender}
              </span>
            </div>
            <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
                {t("profile_birthplace")}
              </span>
              <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight truncate">
                {coachData.birthPlace}
              </span>
            </div>
            <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
                {t("profile_birthdate")}
              </span>
              <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
                {coachData.birthDate}
              </span>
            </div>
            <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
                {t("profile_age")}
              </span>
              <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
                {coachData.age}
              </span>
            </div>
            <div className="bg-slate-50/75 p-3 rounded-xl border border-slate-100/90 flex flex-col justify-center">
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 block mb-0.5">
                {t("profile_religion")}
              </span>
              <span className="font-extrabold text-slate-800 text-xs sm:text-sm tracking-tight">
                {coachData.religion}
              </span>
            </div>
          </div>
        </div>

        {/* KARTU 3: IDENTITAS RESMI DAN KONTAK */}
        <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100/80 shadow-xs flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-800 tracking-tight">
                  {t("profile_official_doc")}
                </h3>
                <span className="text-[10px] font-semibold text-slate-400">
                  {t("profile_doc_desc")}
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                setIsEditModalOpen(true);
              }}
              className="text-xs font-bold text-sky-500 hover:text-sky-700 flex items-center space-x-1 py-1 px-2.5 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 mr-1" />
              <span>{t("profile_edit")}</span>
            </button>
          </div>

          <div className="space-y-3.5 text-xs">
            {isStaff && coachData.griisId && coachData.griisId !== "-" && (
              <div className="bg-slate-50/60 p-2.5 rounded-lg border border-slate-100">
                <span className="text-[10px] font-semibold text-slate-400 block">ID Pegawai / NIP</span>
                <span className="font-bold text-slate-800 font-mono text-xs">{coachData.griisId}</span>
              </div>
            )}
            {isStaff && coachData.joinDate && coachData.joinDate !== "-" && (
              <div className="bg-slate-50/60 p-2.5 rounded-lg border border-slate-100">
                <span className="text-[10px] font-semibold text-slate-400 block">Tanggal Bergabung</span>
                <span className="font-bold text-slate-800 font-mono text-xs">{coachData.joinDate}</span>
              </div>
            )}
            <div className="bg-slate-50/60 p-2.5 rounded-lg border border-slate-100">
              <span className="text-[10px] font-semibold text-slate-400 block">{t("profile_nik")}</span>
              <span className="font-bold text-slate-800 font-mono text-xs">{coachData.nik}</span>
            </div>

            <div className="flex items-center space-x-3 pt-1">
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <span className="text-[11px] text-slate-400 font-medium block">Email</span>
                <span className="font-bold text-slate-800 break-all">{coachData.email}</span>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <span className="text-[11px] text-slate-400 font-medium block">{t("profile_phone")}</span>
                <span className="font-bold text-slate-800 font-mono">{coachData.phone}</span>
              </div>
            </div>

            <div className="flex items-start space-x-3 pt-1 border-t border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <span className="text-[11px] text-slate-400 font-medium block">{t("profile_address")}</span>
                <span className="font-semibold text-slate-700 leading-relaxed text-xs block mt-0.5">
                  {coachData.address}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* LOGOUT / KELUAR BUTTON MODULE */}
        <div className="pt-4 space-y-3">
          <button
            onClick={toggleLanguage}
            className="w-full py-3.5 px-5 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 active:scale-[0.98] text-slate-700 font-bold rounded-2xl shadow-xs transition-all flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white p-1.5 rounded-lg shadow-sm">
                <Globe className="w-5 h-5 text-slate-500 group-hover:text-blue-500 transition-colors" />
              </div>
              <div className="flex flex-col items-start">
                <span className="text-sm font-extrabold text-slate-800 leading-none mb-1">
                  {t("profile_app_lang")}
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  {lang === 'id' ? 'Indonesia' : 'English'}
                </span>
              </div>
            </div>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
              {t("profile_switch_lang")}
            </span>
          </button>

          <button
            onClick={handleLogout}
            className="w-full py-3.5 px-5 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 active:scale-[0.98] text-rose-600 font-extrabold rounded-2xl shadow-xs transition-all flex items-center justify-center space-x-2 cursor-pointer group"
          >
            <LogOut className="w-5 h-5 text-rose-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>{t("coach_profile_logout")}</span>
          </button>
        </div>
      </div>
      
      {/* MODAL EDIT PROFIL PELATIH */}
      <EditCoachProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        initialData={{
          fullName: coachData.fullName,
          nickname: coachData.nickname,
          gender: coachData.gender,
          birthPlace: coachData.birthPlace,
          birthDate:
            editedProfile?.birthDate ||
            mergedProfile?.birth_date ||
            mergedProfile?.birthdate ||
            mergedProfile?.date_of_birth ||
            mergedProfile?.dob ||
            mergedProfile?.tanggal_lahir ||
            mergedProfile?.tgl_lahir ||
            user?.profiles?.coach?.birth_date ||
            user?.profiles?.employee?.birth_date ||
            "1990-04-12",
          religion: coachData.religion,
          nik: coachData.nik,
          phone: coachData.phone,
          email: coachData.email,
          address: coachData.address,
          specialization: coachData.specialization,
          license: coachData.license,
          griisId: coachData.griisId,
          joinDate:
            editedProfile?.joinDate ||
            mergedProfile?.join_date ||
            mergedProfile?.joined_at ||
            mergedProfile?.hire_date ||
            mergedProfile?.hired_at ||
            mergedProfile?.start_date ||
            mergedProfile?.tanggal_masuk ||
            mergedProfile?.tgl_masuk ||
            mergedProfile?.tanggal_bergabung ||
            mergedProfile?.tgl_bergabung ||
            user?.profiles?.coach?.join_date ||
            user?.profiles?.employee?.join_date ||
            "2023-01-15",
        }}
        onSave={handleSaveProfile}
      />

      <MobileDock />
    </div>
  );
}
