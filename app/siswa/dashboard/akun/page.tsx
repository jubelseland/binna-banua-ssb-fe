"use client";
// Force rebuild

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
  Loader2,
  Trophy,
} from "lucide-react";
import { useMe, useLogout } from "@/lib/auth/use-me";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  useStudentProfile,
  useStudentGuardians,
  useUpdateStudentProfile,
  useUpdateStudentGuardian,
  useUpdateStudentPhoto,
} from "@/lib/api/students/use-students";
import { studentsService } from "@/lib/api/students/students.service";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@/store/i18n-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { resolveAvatarUrl } from "@/lib/auth/config";
import {
  EditBiodataModal,
  type StudentBiodataFormData,
} from "@/components/features/student/edit-biodata-modal";
import { EditGuardianModal } from "@/components/features/student/edit-guardian-modal";

export default function StudentAccountPage() {
  const { t, lang, toggleLanguage } = useTranslation();
  const logout = useLogout();
  const { data: me } = useMe();
  const storedUser = usePwaUserStore((state) => state.user);
  const user = me ?? storedUser;
  const { data: apiStudentProfile } = useStudentProfile();
  const { data: apiGuardians } = useStudentGuardians();
  const updateProfileMutation = useUpdateStudentProfile();
  const updateGuardianMutation = useUpdateStudentGuardian();
  const updatePhotoMutation = useUpdateStudentPhoto();

  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"pribadi" | "orangTua">("pribadi");
  const [isEditBiodataOpen, setIsEditBiodataOpen] = useState(false);
  const [isEditGuardianOpen, setIsEditGuardianOpen] = useState(false);
  const [editedBiodata, setEditedBiodata] = useState<Partial<StudentBiodataFormData> | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Gabungkan profil siswa dari API student/me dan user.profiles.student (dari auth me / login)
  const studentProfile = {
    ...(user?.profiles?.student ?? {}),
    ...(apiStudentProfile ?? {}),
  } as Record<string, any>;

  // Ambil URL foto siswa dari photoPreview, lalu field profil API
  const avatarSrc =
    photoPreview ||
    resolveAvatarUrl(
      studentProfile?.photo_url ||
      studentProfile?.photo_path ||
      studentProfile?.photo ||
      studentProfile?.foto ||
      studentProfile?.avatar_url ||
      user?.avatar_url ||
      (user as any)?.photo_url
    );

  // Format tanggal lahir
  const rawBirthDate =
    studentProfile?.birthdate ||
    studentProfile?.tanggal_lahir ||
    studentProfile?.birth_date;
  const formattedBirthDate = rawBirthDate
    ? new Date(rawBirthDate).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

  // Hitung usia secara dinamis
  let calculatedAge = "-";
  if (rawBirthDate) {
    const birth = new Date(rawBirthDate);
    if (!isNaN(birth.getTime())) {
      const today = new Date();
      let ageNum = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        ageNum--;
      }
      if (ageNum >= 0 && ageNum < 120) {
        calculatedAge = String(ageNum);
      }
    }
  } else if (studentProfile?.birth_year) {
    const by = Number(studentProfile.birth_year);
    if (!isNaN(by)) {
      calculatedAge = String(new Date().getFullYear() - by);
    }
  }

  // Format jenis kelamin
  const rawGender =
    studentProfile?.gender ||
    studentProfile?.jenis_kelamin ||
    (user as any)?.gender;
  let genderLabel = "-";
  if (rawGender) {
    const g = String(rawGender).toUpperCase();
    if (g === "L" || g.includes("LAKI") || g.includes("MALE")) {
      genderLabel = "Laki-laki";
    } else if (g === "P" || g.includes("PEREMPUAN") || g.includes("FEMALE")) {
      genderLabel = "Perempuan";
    } else {
      genderLabel = String(rawGender);
    }
  }

  // Format tanggal masuk
  const rawJoinDate =
    studentProfile?.join_date ||
    studentProfile?.tanggal_masuk ||
    studentProfile?.created_at;
  const formattedJoinDate = rawJoinDate
    ? new Date(rawJoinDate).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

  // Data Wali / Orang Tua dari endpoint /pwa/student/guardians atau profil
  const effectiveGuardians = useMemo(() => {
    const list: any[] = [];
    if (Array.isArray(apiGuardians) && apiGuardians.length > 0) {
      list.push(...apiGuardians);
    } else if (Array.isArray(studentProfile?.guardians) && studentProfile.guardians.length > 0) {
      list.push(...studentProfile.guardians);
    } else if (Array.isArray((user?.profiles as any)?.guardians) && (user?.profiles as any).guardians.length > 0) {
      list.push(...(user?.profiles as any).guardians);
    }

    const hasFather = list.some((g: any) => {
      const r = String(g.relation || "").toLowerCase();
      return r.includes("ayah") || r.includes("father") || r.includes("bapak");
    });
    const hasMother = list.some((g: any) => {
      const r = String(g.relation || "").toLowerCase();
      return r.includes("ibu") || r.includes("mother");
    });

    if (!hasFather && studentProfile?.father) {
      list.unshift({
        id: studentProfile.father.id || "father",
        name: studentProfile.father.name || studentProfile.father_name || "Ayah",
        relation: "Ayah",
        occupation: studentProfile.father.occupation || studentProfile.father_occupation || "",
        address: studentProfile.father.address || studentProfile.address || "",
        phone: studentProfile.father.phone || "",
        ...studentProfile.father,
      });
    }

    if (!hasMother && studentProfile?.mother) {
      list.push({
        id: studentProfile.mother.id || "mother",
        name: studentProfile.mother.name || studentProfile.mother_name || "Ibu",
        relation: "Ibu",
        occupation: studentProfile.mother.occupation || studentProfile.mother_occupation || "",
        address: studentProfile.mother.address || studentProfile.address || "",
        phone: studentProfile.mother.phone || "",
        ...studentProfile.mother,
      });
    }

    if (list.length === 0) {
      list.push({
        id: "father",
        name: studentProfile?.father_name || "Ayah",
        relation: "Ayah",
        occupation: studentProfile?.father_occupation || "",
        address: studentProfile?.address || "",
        phone: studentProfile?.emergency_phone || "",
      });
      list.push({
        id: "mother",
        name: studentProfile?.mother_name || "Ibu",
        relation: "Ibu",
        occupation: studentProfile?.mother_occupation || "",
        address: studentProfile?.address || "",
        phone: studentProfile?.emergency_phone || "",
      });
    }

    return list;
  }, [apiGuardians, studentProfile, user]);

  const guardians = effectiveGuardians;

  const father =
    guardians.find((g: any) => {
      const r = String(g?.relation || "").toLowerCase();
      return r.includes("ayah") || r.includes("bapak") || r.includes("father");
    }) ||
    (guardians.length > 0 && !String(guardians[0]?.relation || "").toLowerCase().includes("ibu")
      ? guardians[0]
      : null) ||
    studentProfile?.father;

  // Wali ke-2 / Ibu / Wali: Prioritas relasi ibu, jika bukan ibu ambil wali lain yang bukan father
  const mother =
    guardians.find((g: any) => {
      const r = String(g?.relation || "").toLowerCase();
      return r.includes("ibu") || r.includes("mother");
    }) ||
    guardians.find((g: any) => g !== father) ||
    studentProfile?.mother ||
    studentProfile?.guardian ||
    studentProfile?.wali;

  const generalGuardian = guardians[0] || {};

  const rawResolvedFullName =
    studentProfile?.name ||
    studentProfile?.nama ||
    studentProfile?.full_name ||
    user?.name ||
    "-";
  const resolvedFullName = editedBiodata?.fullName ?? rawResolvedFullName;

  // Nama panggilan: prioritas dari editedBiodata, lalu API, jika kosong ambil kata pertama dari nama lengkap
  const rawResolvedNickname =
    studentProfile?.nickname ||
    studentProfile?.nama_panggilan ||
    studentProfile?.panggilan ||
    (resolvedFullName !== "-" ? resolvedFullName.trim().split(/\s+/)[0] : "-");
  const resolvedNickname = editedBiodata?.nickname ?? rawResolvedNickname;

  // Format gender jika ada editan
  let currentGender = genderLabel;
  if (editedBiodata?.gender) {
    currentGender = editedBiodata.gender === "P" ? "Perempuan" : "Laki-laki";
  }

  // Format tanggal lahir & usia jika ada editan
  let currentBirthDate = formattedBirthDate;
  let currentAge = calculatedAge;
  if (editedBiodata?.birthDate) {
    const bDate = new Date(editedBiodata.birthDate);
    if (!isNaN(bDate.getTime())) {
      currentBirthDate = bDate.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const today = new Date();
      let ageNum = today.getFullYear() - bDate.getFullYear();
      const m = today.getMonth() - bDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < bDate.getDate())) {
        ageNum--;
      }
      if (ageNum >= 0 && ageNum < 120) {
        currentAge = String(ageNum);
      }
    }
  }

  // Resolusi Kelompok Usia murni dari data API
  const resolvedKelompokUsia = useMemo(() => {
    const userStudent = user?.profiles?.student as any;
    const rawCandidates = [
      studentProfile?.kelompok_usia,
      studentProfile?.kelompok_umur,
      studentProfile?.ku,
      studentProfile?.age_class,
      studentProfile?.age_group,
      studentProfile?.ageClass,
      studentProfile?.ageGroup,
      studentProfile?.batch?.age_class?.name,
      studentProfile?.batch?.age_class?.code,
      studentProfile?.batch?.age_class,
      studentProfile?.batch?.name,
      studentProfile?.batch_name,
      studentProfile?.class_name,
      studentProfile?.kelas,
      studentProfile?.group_class,
      studentProfile?.groupClass,
      studentProfile?.squad?.age_class?.name,
      studentProfile?.squad?.age_class?.code,
      studentProfile?.squad?.age_class,
      studentProfile?.squad?.ageClass?.name,
      studentProfile?.squad?.ageClass?.code,
      studentProfile?.squad?.ageClass,
      studentProfile?.squad?.name,
      studentProfile?.squad_name,
      userStudent?.age_class,
      userStudent?.kelompok_usia,
      userStudent?.kelompok_umur,
      userStudent?.ku,
      userStudent?.batch?.name,
      userStudent?.batch_name,
      userStudent?.class_name,
      userStudent?.kelas,
      userStudent?.group_class,
      (user as any)?.age_class,
      (user as any)?.kelompok_usia,
      (user as any)?.kelas,
      (user as any)?.batch?.name,
    ];

    for (const cand of rawCandidates) {
      if (
        typeof cand === "string" &&
        cand.trim() &&
        cand.trim() !== "-" &&
        !cand.toLowerCase().includes("undefined") &&
        !cand.toLowerCase().includes("null")
      ) {
        let val = cand.trim();
        // Hapus 'K' di depan jika ada (misal KU-12 / KU 12 -> U-12 / U 12), sesuaikan dengan data asli dari API
        if (/^k(u[\s-]?\d+)/i.test(val)) {
          val = val.replace(/^k/i, "");
        } else if (/^ku/i.test(val)) {
          val = val.replace(/^k/i, "");
        }
        return val;
      } else if (typeof cand === "number" && cand > 0 && cand < 100) {
        return `U ${cand}`;
      }
    }

    if (studentProfile?.age != null && !isNaN(Number(studentProfile.age))) {
      return `U ${studentProfile.age}`;
    }
    if (userStudent?.age != null && !isNaN(Number(userStudent.age))) {
      return `U ${userStudent.age}`;
    }

    const effectiveAge = currentAge !== "-" ? currentAge : calculatedAge;
    if (effectiveAge && effectiveAge !== "-" && !isNaN(Number(effectiveAge))) {
      const ageNum = Number(effectiveAge);
      if (ageNum >= 5 && ageNum <= 25) {
        return `U ${ageNum}`;
      }
    }

    if (rawBirthDate) {
      const bYear = new Date(rawBirthDate).getFullYear();
      if (!isNaN(bYear)) {
        const age = new Date().getFullYear() - bYear;
        if (age >= 5 && age <= 25) {
          return `U ${age}`;
        }
      }
    }

    if (studentProfile?.birth_year) {
      const by = Number(studentProfile.birth_year);
      if (!isNaN(by) && by > 1990) {
        const age = new Date().getFullYear() - by;
        if (age >= 5 && age <= 25) {
          return `U ${age}`;
        }
      }
    }

    return "U 12";
  }, [
    studentProfile,
    user?.profiles?.student,
    currentAge,
    calculatedAge,
    rawBirthDate,
  ]);

  // Data Siswa dari API
  const studentData = {
    fullName: resolvedFullName,
    nickname: resolvedNickname,
    ssbName:
      studentProfile?.ssb_name ||
      studentProfile?.tenant_name ||
      studentProfile?.tenant?.name ||
      (user as any)?.tenant?.name ||
      "SSB Binna Banua",
    griisId:
      studentProfile?.griis_id ||
      studentProfile?.player_number ||
      studentProfile?.nisn ||
      studentProfile?.id ||
      "-",
    birthPlace:
      editedBiodata?.birthPlace ??
      studentProfile?.birth_place ??
      studentProfile?.tempat_lahir ??
      studentProfile?.birthplace ??
      "-",
    birthDate: currentBirthDate,
    age: currentAge,
    gender: currentGender,
    religion:
      editedBiodata?.religion ??
      studentProfile?.religion ??
      studentProfile?.agama ??
      "-",
    email:
      studentProfile?.email ||
      user?.email ||
      "-",
    nik:
      studentProfile?.nik ||
      studentProfile?.no_nik ||
      studentProfile?.no_ktp ||
      "-",
    nisn:
      studentProfile?.nisn ||
      studentProfile?.no_nisn ||
      (user as any)?.nisn ||
      "-",
    kelompokUsia: resolvedKelompokUsia,
    groupClass: resolvedKelompokUsia,
    position:
      studentProfile?.position ||
      studentProfile?.posisi ||
      studentProfile?.player_position ||
      "-",
    entryDate: formattedJoinDate,
    phone:
      editedBiodata?.phone ??
      studentProfile?.phone ??
      studentProfile?.no_hp ??
      studentProfile?.telepon ??
      user?.phone ??
      "-",
    address:
      editedBiodata?.address ??
      studentProfile?.address ??
      studentProfile?.alamat ??
      (user as any)?.address ??
      "-",
  };

  // Data Orang Tua dari API
  const parentsData = {
    fatherName:
      father?.name ||
      studentProfile?.father_name ||
      studentProfile?.nama_ayah ||
      "-",
    fatherOccupation:
      father?.occupation ||
      studentProfile?.father_occupation ||
      studentProfile?.pekerjaan_ayah ||
      "-",
    motherName:
      mother?.name ||
      mother?.nama ||
      studentProfile?.mother_name ||
      studentProfile?.nama_ibu ||
      studentProfile?.guardian_name ||
      studentProfile?.nama_wali ||
      studentProfile?.wali_name ||
      studentProfile?.guardian?.name ||
      studentProfile?.wali?.name ||
      "-",
    motherOccupation:
      mother?.occupation ||
      mother?.pekerjaan ||
      studentProfile?.mother_occupation ||
      studentProfile?.pekerjaan_ibu ||
      studentProfile?.guardian_occupation ||
      studentProfile?.pekerjaan_wali ||
      studentProfile?.wali_occupation ||
      studentProfile?.guardian?.occupation ||
      studentProfile?.wali?.occupation ||
      "-",
    emergencyPhone:
      father?.phone ||
      mother?.phone ||
      generalGuardian?.phone ||
      studentProfile?.emergency_phone ||
      studentProfile?.guardian_phone ||
      "-",
    parentsEmail:
      father?.email ||
      mother?.email ||
      generalGuardian?.email ||
      studentProfile?.guardian_email ||
      studentProfile?.parents_email ||
      "-",
    parentsAddress:
      father?.address ||
      mother?.address ||
      generalGuardian?.address ||
      studentProfile?.parent_address ||
      studentProfile?.address ||
      "-",
  };

  const handleEdit = (section: string) => {
    if (section.toLowerCase().includes("identitas") || section.toLowerCase().includes("biodata")) {
      setIsEditBiodataOpen(true);
      return;
    }
    if (section.toLowerCase().includes("orang tua") || section.toLowerCase().includes("wali")) {
      setIsEditGuardianOpen(true);
      return;
    }
    if (section.toLowerCase().includes("foto")) {
      fileInputRef.current?.click();
      return;
    }
    toast.info(`Mode Edit: ${section}`, {
      description: "Membuka formulir pembaruan data secara aman dengan enkripsi SSB...",
      duration: 2500,
    });
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 5 MB");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);

    setIsUploadingPhoto(true);
    const toastId = toast.loading("Mengunggah foto profil...");
    try {
      await updatePhotoMutation.mutateAsync(file);
      toast.success("Foto profil berhasil diperbarui", { id: toastId });
    } catch (err: any) {
      console.error("Gagal mengunggah foto profil:", err);
      setPhotoPreview(null);
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Gagal mengunggah foto profil. Silakan coba lagi.";
      toast.error(errorMsg, { id: toastId });
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSaveBiodata = async (formData: StudentBiodataFormData) => {
    const payload = {
      name: formData.fullName,
      gender: formData.gender === "female" || formData.gender === "P" ? "female" : "male",
      address: formData.address || "",
      religion: (formData.religion || "").toLowerCase(),
      birth_date: formData.birthDate,
      birth_place: formData.birthPlace,
      phone: formData.phone || "",
    };

    const toastId = toast.loading("Menyimpan biodata...");
    try {
      await updateProfileMutation.mutateAsync(payload);
      setEditedBiodata(formData);
      toast.success(t("profile_edit_success"), { id: toastId });
      setIsEditBiodataOpen(false);
    } catch (err: any) {
      console.error("Update profil siswa gagal:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Gagal menyimpan biodata siswa.";
      toast.error(msg, { id: toastId });
    }
  };

  const handleSaveGuardian = async (
    guardianId: string | number,
    data: { occupation: string; address: string; name?: string; phone?: string }
  ) => {
    const toastId = toast.loading("Menyimpan data wali...");
    try {
      const isNamedId = String(guardianId) === "father" || String(guardianId) === "mother";
      if (!isNamedId && !isNaN(Number(guardianId))) {
        await updateGuardianMutation.mutateAsync({
          guardianId,
          payload: {
            occupation: data.occupation,
            address: data.address,
            name: data.name ?? "",
            phone: data.phone ?? "",
          },
        });
      } else {
        const profilePayload: Record<string, any> = {};
        if (String(guardianId) === "father") {
          if (data.name !== undefined) profilePayload.father_name = data.name;
          if (data.occupation !== undefined) profilePayload.father_occupation = data.occupation;
          if (data.phone !== undefined) profilePayload.emergency_phone = data.phone;
        } else if (String(guardianId) === "mother") {
          if (data.name !== undefined) profilePayload.mother_name = data.name;
          if (data.occupation !== undefined) profilePayload.mother_occupation = data.occupation;
          if (data.phone !== undefined) profilePayload.emergency_phone = data.phone;
        }
        if (data.address !== undefined) profilePayload.address = data.address;

        try {
          await updateGuardianMutation.mutateAsync({
            guardianId,
            payload: {
              occupation: data.occupation,
              address: data.address,
              name: data.name ?? "",
              phone: data.phone ?? "",
            },
          });
        } catch {
          if (Object.keys(profilePayload).length > 0) {
            await updateProfileMutation.mutateAsync(profilePayload);
          }
        }
      }
      toast.success("Data orang tua/wali berhasil diperbarui", { id: toastId });
      setIsEditGuardianOpen(false);
    } catch (err: any) {
      console.error("Update data wali gagal:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Gagal memperbarui data orang tua/wali.";
      toast.error(msg, { id: toastId });
    }
  };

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
          {/* <span className="text-[11px] font-extrabold uppercase tracking-widest bg-white/20 px-3 py-1 rounded-full text-white backdrop-blur-md mb-4 border border-white/30 flex items-center space-x-1.5">
            <Sparkles className="w-3 h-3 text-yellow-200" />
            <span>Profil Resmi Siswa SSB</span>
          </span> */}

            {/* AVATAR PICTURE WITH HIGH-END GLOW & BADGE */}
            <div className="relative mb-3.5">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoChange}
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
              />
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-sky-100 to-white p-1 shadow-[0_8px_25px_rgba(0,0,0,0.15)] flex items-center justify-center relative">
                <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center overflow-hidden">
                  <img
                    src={avatarSrc}
                    alt="Foto Profil Siswa"
                    className="w-full h-full object-cover select-none"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/agim.png";
                    }}
                  />
                </div>
              </div>

              {/* Floating Edit Icon Badge */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white flex items-center justify-center shadow-lg border-2 border-white transition-all duration-150 cursor-pointer disabled:opacity-60"
                title="Ubah Foto Profil"
              >
                {isUploadingPhoto ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Pencil className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

          <div className="flex items-center space-x-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight drop-shadow-sm">
              {studentData.fullName}
            </h1>
            <BadgeCheck className="w-6 h-6 text-sky-200 drop-shadow-sm fill-blue-600" />
          </div>

          <span className="text-xs font-semibold text-sky-100 tracking-wide mt-0.5 mb-5 flex items-center space-x-1.5">
            <span className="inline-flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-200" />
              <span>{studentData.ssbName}</span>
            </span>
            <span>•</span>
            <span className="bg-sky-900/40 px-2 py-0.5 rounded text-[10px] text-yellow-300 border border-sky-400/30">
              {user?.role === "parent" ? "Orang Tua" : user?.role === "teacher" ? "Pelatih" : (studentData.kelompokUsia || "U 12")}
            </span>
          </span>

          {/* INTERACTIVE PILL TABS SWITCHER */}
          {user?.role !== "teacher" && (
            <div className="bg-sky-950/25 p-1.5 rounded-2xl flex items-center justify-between w-full max-w-sm backdrop-blur-md border border-white/20 shadow-inner">
              <button
                onClick={() => setActiveTab("pribadi")}
                className={`flex-1 py-3 px-4 rounded-[18px] text-sm font-bold transition-all duration-300 ${
                  activeTab === "pribadi"
                    ? "bg-white text-sky-600 shadow-[0_2px_12px_rgba(2,132,199,0.15)] ring-1 ring-sky-100"
                    : "text-sky-100 hover:text-white hover:bg-white/10"
                }`}
              >
                {t("profile_tab_personal")}
              </button>
              <button
                onClick={() => setActiveTab("orangTua")}
                className={`flex-1 py-3 px-4 rounded-[18px] text-sm font-bold transition-all duration-300 ${
                  activeTab === "orangTua"
                    ? "bg-white text-sky-600 shadow-[0_2px_12px_rgba(2,132,199,0.15)] ring-1 ring-sky-100"
                    : "text-sky-100 hover:text-white hover:bg-white/10"
                }`}
              >
                {t("profile_tab_parents")}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CONTENT BODY - CLEAN CARD-BASED MODULAR LAYOUT */}
      <div className="p-5 max-w-md mx-auto w-full space-y-5">
        {(user?.role === "parent" ? activeTab === "orangTua" : activeTab === "pribadi") ? (
          <>
            {/* KARTU 1: DATA AKADEMI SEPAK BOLA */}
            <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100/80 shadow-xs flex-shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800 tracking-tight">
                      {t("profile_stats")}
                    </h3>
                    <span className="text-[10px] font-medium text-slate-400">
                      {t("profile_stats_desc")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    {t("profile_class")}
                  </span>
                  <span className="font-extrabold text-slate-800 text-sm">
                    {studentData.groupClass}
                  </span>
                </div>
                <div className="bg-slate-50 rounded-[14px] p-3 border border-slate-100">
                  <span className="text-[11px] text-slate-400 font-semibold block mb-1">
                    {t("profile_nik")}
                  </span>
                  <span className="font-bold text-slate-800 tracking-wide text-sm font-mono">
                    {studentData.nik}
                  </span>
                </div>
              </div>
            </div>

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
                    <span className="text-[10px] font-medium text-slate-400">
                      {t("profile_birth_info")}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditBiodataOpen(true)}
                  className="flex items-center space-x-1.5 text-sky-500 hover:text-sky-600 font-bold text-xs bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>{t("profile_edit")}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-xs">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    {t("profile_nickname")}
                  </span>
                  <span className="font-extrabold text-slate-800 text-sm">
                    {studentData.nickname}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    {t("profile_gender")}
                  </span>
                  <span className="font-bold text-slate-800 text-sm">
                    {studentData.gender}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    {t("profile_birthplace")}
                  </span>
                  <span className="font-bold text-slate-800 text-sm">
                    {studentData.birthPlace}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    {t("profile_birthdate")}
                  </span>
                  <span className="font-bold text-slate-800 text-sm font-mono">
                    {studentData.birthDate}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    {t("profile_age")}
                  </span>
                  <span className="font-bold text-slate-800 text-sm">
                    {studentData.age} {t("profile_years")}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    {t("profile_religion")}
                  </span>
                  <span className="font-bold text-slate-800 text-sm">
                    {studentData.religion}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
              <div className="pt-4">
                <div className="flex items-center space-x-2.5 mb-4">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100/80 shadow-xs flex-shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800 tracking-tight">{t("profile_official_doc")}</h3>
                    <span className="text-[10px] text-slate-400 font-medium">{t("profile_doc_desc")}</span>
                  </div>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="flex items-center space-x-3 pt-1">
                    <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <span className="text-[11px] text-slate-400 font-medium block">{t("profile_email")}</span>
                      <span className="font-bold text-slate-800 break-all">{studentData.email}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <span className="text-[11px] text-slate-400 font-semibold block">{t("profile_phone")}</span>
                      <span className="font-bold text-slate-800 text-xs mt-0.5 block">
                        {studentData.phone}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 pt-1 border-t border-slate-100">
                    <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <span className="text-[11px] text-slate-400 font-semibold block">{t("profile_address")}</span>
                      <span className="font-semibold text-slate-700 leading-relaxed text-xs block mt-0.5">
                        {studentData.address}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-[26px] border border-slate-100 p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] animate-in fade-in duration-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100/80 shadow-xs flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-800 tracking-tight">
                    {t("profile_parent_bio")}
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {t("profile_parent_info")}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditGuardianOpen(true)}
                className="text-xs font-bold text-sky-500 hover:text-sky-700 flex items-center space-x-1 py-1.5 px-3 rounded-lg hover:bg-sky-50 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 mr-1" />
                <span>{t("profile_edit")}</span>
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold block">{t("profile_father")}</span>
                  <span className="font-black text-slate-800 text-sm block mt-0.5">
                    {parentsData.fatherName}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200/60">
                  <span className="text-[11px] text-slate-400 font-semibold block">{t("profile_father_job")}</span>
                  <span className="font-bold text-slate-700">{parentsData.fatherOccupation}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold block">{t("profile_mother")}</span>
                  <span className="font-black text-slate-800 text-sm block mt-0.5">
                    {parentsData.motherName}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200/60">
                  <span className="text-[11px] text-slate-400 font-semibold block">
                    {mother?.relation && !String(mother.relation).toLowerCase().includes("ibu")
                      ? "Pekerjaan Wali"
                      : t("profile_mother_job")}
                  </span>
                  <span className="font-bold text-slate-700">{parentsData.motherOccupation}</span>
                </div>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0 border border-rose-100">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold block">{t("profile_emergency_phone")}</span>
                  <span className="font-extrabold text-rose-600 text-sm font-mono block">
                    {parentsData.emergencyPhone}
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-3 pt-2 border-t border-slate-100">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 mt-0.5 border border-sky-100">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <span className="text-[11px] text-slate-400 font-semibold block">{t("profile_parent_address")}</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block pr-2 leading-relaxed">
                    {parentsData.parentsAddress}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LANGUAGE & LOGOUT BUTTON MODULE */}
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
                <span className="text-[10px] text-slate-500 font-medium">
                  {t("profile_switch_lang")}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md uppercase">
                {lang}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>

          <button
            onClick={handleLogout}
            className="w-full py-3.5 px-5 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 active:scale-[0.98] text-rose-600 font-extrabold rounded-2xl shadow-xs transition-all flex items-center justify-center space-x-2 cursor-pointer group"
          >
            <LogOut className="w-5 h-5 text-rose-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>{t("profile_logout")}</span>
          </button>
        </div>
      </div>
      
      <EditBiodataModal
        isOpen={isEditBiodataOpen}
        onClose={() => setIsEditBiodataOpen(false)}
        initialData={{
          fullName: studentData.fullName !== "-" ? studentData.fullName : "",
          nickname: studentData.nickname !== "-" ? studentData.nickname : "",
          gender:
            editedBiodata?.gender ||
            (studentProfile?.gender === "female" || genderLabel === "Perempuan" ? "female" : "male"),
          birthPlace: studentData.birthPlace !== "-" ? studentData.birthPlace : "",
          birthDate:
            editedBiodata?.birthDate ||
            (rawBirthDate ? String(rawBirthDate).split("T")[0] : ""),
          religion: studentData.religion !== "-" ? studentData.religion : "Islam",
          phone: studentData.phone !== "-" ? studentData.phone : "",
          address: studentData.address !== "-" ? studentData.address : "",
        }}
        onSave={handleSaveBiodata}
      />

      <EditGuardianModal
        isOpen={isEditGuardianOpen}
        onClose={() => setIsEditGuardianOpen(false)}
        guardians={effectiveGuardians}
        onSave={handleSaveGuardian}
      />

      <MobileDock />
    </div>
  );
}
