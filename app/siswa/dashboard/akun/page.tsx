"use client";
// Force rebuild

import React, { useState } from "react";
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
} from "lucide-react";
import { useMe, useLogout } from "@/lib/auth/use-me";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { MobileDock } from "@/components/layouts/mobile-dock";

export default function StudentAccountPage() {
  const logout = useLogout();
  const { data: me } = useMe();
  const storedUser = usePwaUserStore((state) => state.user);
  const user = me ?? storedUser;
  const [activeTab, setActiveTab] = useState<"pribadi" | "orangTua">("pribadi");

  const studentProfile = user?.profiles?.student;

  // Data Siswa yang direkreasikan persis dari rujukan foto Anda namun dengan visual super-rapi
  const studentData = {
    fullName: user?.name ?? studentProfile?.name ?? "Pemain SSB",
    nickname: "Mei", // Dummy
    ssbName: "SSB Binna Banua",
    griisId: "1706180000", // Dummy
    birthPlace: "California", // Dummy
    birthDate: studentProfile?.birthdate ? new Date(studentProfile.birthdate).toLocaleDateString('id-ID', {day: '2-digit', month: 'short', year: 'numeric'}) : "08-Mar-2006",
    age: studentProfile?.birth_year ? `${new Date().getFullYear() - studentProfile.birth_year} tahun` : "17 tahun",
    gender: studentProfile?.gender === 'P' ? "Perempuan" : studentProfile?.gender === 'L' ? "Laki-laki" : "Perempuan",
    religion: "Islam", // Dummy
    email: user?.email ?? "meimei@gmail.com",
    nik: "321234567897", // Dummy
    nisn: "321234567897", // Dummy
    groupClass: "KU-17", // Dummy
    position: "Pemain (Forward)", // Dummy
    entryDate: studentProfile?.join_date ? new Date(studentProfile.join_date).toLocaleDateString('id-ID', {day: '2-digit', month: 'short', year: 'numeric'}) : "12-Sep-2020",
    phone: user?.phone ?? "08123456789",
    address: studentProfile?.address ?? "Perum Depok Alam Lestari C.4, Kota Depok, Jawa Barat",
  };

  // Data Orang Tua (Lengkap untuk Tab Kedua)
  const parentsData = {
    fatherName: "H. Budi Santosa, S.T.",
    fatherOccupation: "Wiraswasta / Konsultan",
    motherName: "Hj. Siti Aisyah, S.E.",
    motherOccupation: "Ibu Rumah Tangga / Wirausaha",
    emergencyPhone: "0811-9988-7766 (Ayah)",
    parentsEmail: "orangtua.mei@gmail.com",
    parentsAddress: "Perum Depok Alam Lestari C.4, Kota Depok, Jawa Barat",
  };

  const handleEdit = (section: string) => {
    toast.info(`Mode Edit: ${section}`, {
      description: "Membuka formulir pembaruan data secara aman dengan enkripsi SSB...",
      duration: 2500,
    });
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
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-sky-100 to-white p-1 shadow-[0_8px_25px_rgba(0,0,0,0.15)] flex items-center justify-center relative">
              <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center overflow-hidden">
                <img
                  src={user?.avatar_url ?? "/agim.png"}
                  alt="Foto Profil Siswa"
                  className="w-full h-full object-cover select-none"
                />
              </div>
            </div>

            {/* Floating Edit Icon Badge */}
            <button
              onClick={() => handleEdit("Foto & Identitas Utama")}
              className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white flex items-center justify-center shadow-lg border-2 border-white transition-all duration-150 cursor-pointer"
              title="Ubah Foto Profil"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center space-x-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight drop-shadow-sm">
              {studentData.fullName}
            </h1>
            <BadgeCheck className="w-6 h-6 text-sky-200 drop-shadow-sm fill-blue-600" />
          </div>

          <span className="text-xs font-semibold text-sky-100 tracking-wide mt-0.5 mb-5 flex items-center space-x-1">
            <span>🛡️ {studentData.ssbName}</span>
            <span>•</span>
            <span className="bg-sky-900/40 px-2 py-0.5 rounded text-[10px] text-yellow-300 border border-sky-400/30">
              {user?.role === "parent" ? "Orang Tua" : user?.role === "teacher" ? "Pelatih" : `Kelas ${studentData.groupClass}`}
            </span>
          </span>

          {/* INTERACTIVE PILL TABS SWITCHER */}
          {user?.role !== "teacher" && (
            <div className="bg-sky-950/25 p-1.5 rounded-2xl flex items-center justify-between w-full max-w-sm backdrop-blur-md border border-white/20 shadow-inner">
              <button
                onClick={() => setActiveTab("pribadi")}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer ${activeTab === "pribadi"
                  ? "bg-white text-sky-600 shadow-md scale-[1.02]"
                  : "text-sky-100 hover:text-white"
                  }`}
              >
                {user?.role === "parent" ? "Data Saya" : "Data Pribadi"}
              </button>
              <button
                onClick={() => setActiveTab("orangTua")}
                className={`flex-1 py-2 rounded-xl text-xs font-extrabold tracking-wide transition-all duration-200 cursor-pointer ${activeTab === "orangTua"
                  ? "bg-white text-sky-600 shadow-md scale-[1.02]"
                  : "text-sky-100 hover:text-white"
                  }`}
              >
                {user?.role === "parent" ? "Data Anak" : "Data Orang Tua"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CONTENT BODY - CLEAN CARD-BASED MODULAR LAYOUT (NO MORE UGLY BORING TEXT COLUMNS) */}
      <div className="p-5 max-w-md mx-auto w-full space-y-5">
        {(user?.role === "parent" ? activeTab === "orangTua" : activeTab === "pribadi") ? (
          <>
            {/* KARTU 1: DATA AKADEMI SEPAK BOLA */}
            <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-base border border-sky-100 shadow-xs">
                    ⚽
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800 tracking-tight">
                      Data Akademi & Karir
                    </h3>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Terakreditasi GRIIS PSSI
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleEdit("Data Akademi")}
                  className="text-xs font-bold text-sky-500 hover:text-sky-700 flex items-center space-x-1 py-1 px-2.5 rounded-lg hover:bg-sky-50 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5 mr-1" />
                  <span>Ubah</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    ID GRIIS
                  </span>
                  <span className="font-extrabold text-slate-800 text-sm tracking-tight font-mono">
                    {studentData.griisId}
                  </span>
                </div>
                <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Kelas / Kelompok
                  </span>
                  <span className="font-extrabold text-sky-600 text-sm tracking-tight">
                    {studentData.groupClass}
                  </span>
                </div>
                <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Posisi Bermain
                  </span>
                  <span className="font-extrabold text-slate-800 text-xs">
                    {studentData.position}
                  </span>
                </div>
                <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/80">
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Tanggal Masuk
                  </span>
                  <span className="font-extrabold text-slate-800 text-xs font-mono">
                    {studentData.entryDate}
                  </span>
                </div>
              </div>
            </div>

            {/* KARTU 2: BIODATA DAN DATA DIRI */}
            <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-base border border-purple-100">
                    👤
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800 tracking-tight">
                      Biodata Pribadi
                    </h3>
                    <span className="text-[10px] font-semibold text-slate-400">
                      Informasi Kelahiran & Fisik
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleEdit("Biodata Pribadi")}
                  className="text-xs font-bold text-sky-500 hover:text-sky-700 flex items-center space-x-1 py-1 px-2.5 rounded-lg hover:bg-sky-50 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5 mr-1" />
                  <span>Ubah</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-xs">
                <div>
                  <span className="text-[11px] font-medium text-slate-400 block">Nama Panggilan</span>
                  <span className="font-extrabold text-slate-800 text-sm">{studentData.nickname}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 block">Jenis Kelamin</span>
                  <span className="font-bold text-slate-800">{studentData.gender}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 block">Tempat Lahir</span>
                  <span className="font-bold text-slate-800">{studentData.birthPlace}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 block">Tanggal Lahir</span>
                  <span className="font-bold text-slate-800 font-mono">{studentData.birthDate}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 block">Usia</span>
                  <span className="font-bold text-slate-800">{studentData.age}</span>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 block">Agama</span>
                  <span className="font-bold text-slate-800">{studentData.religion}</span>
                </div>
              </div>
            </div>

            {/* KARTU 3: IDENTITAS RESMI DAN KONTAK */}
            <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-base border border-emerald-100">
                    🪪
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800 tracking-tight">
                      Dokumen Resmi & Kontak
                    </h3>
                    <span className="text-[10px] font-semibold text-slate-400">
                      NIK, NISN, & Alamat Rumah
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50/60 p-2.5 rounded-lg border border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-400 block">NIK KTP/KIA</span>
                    <span className="font-bold text-slate-800 font-mono text-xs">{studentData.nik}</span>
                  </div>
                  <div className="bg-slate-50/60 p-2.5 rounded-lg border border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-400 block">NISN Sekolah</span>
                    <span className="font-bold text-slate-800 font-mono text-xs">{studentData.nisn}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-3 pt-1">
                  <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <span className="text-[11px] text-slate-400 font-medium block">Email Siswa</span>
                    <span className="font-bold text-slate-800 break-all">{studentData.email}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <span className="text-[11px] text-slate-400 font-medium block">Telepon Siswa (WhatsApp)</span>
                    <span className="font-bold text-slate-800 font-mono">{studentData.phone}</span>
                  </div>
                </div>

                <div className="flex items-start space-x-3 pt-1 border-t border-slate-100">
                  <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <span className="text-[11px] text-slate-400 font-medium block">Alamat Tempat Tinggal</span>
                    <span className="font-semibold text-slate-700 leading-relaxed text-xs block mt-0.5">
                      {studentData.address}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* TAB 2: DATA ORANG TUA / WALI (PRESENTING CLEAN ENTERPRISE CARD) */
          <div className="bg-white rounded-[26px] border border-slate-100 p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] animate-in fade-in duration-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg border border-amber-100">
                  👨‍👩‍👧
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-800 tracking-tight">
                    Data Orang Tua & Wali
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Kontak Darurat & Wali Hukum
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleEdit("Data Orang Tua")}
                className="text-xs font-bold text-sky-500 hover:text-sky-700 flex items-center space-x-1 py-1.5 px-3 rounded-lg hover:bg-sky-50 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 mr-1" />
                <span>Ubah</span>
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Nama Ayah / Wali</span>
                  <span className="font-black text-slate-800 text-sm block mt-0.5">
                    {parentsData.fatherName}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200/60">
                  <span className="text-[11px] text-slate-400 font-semibold block">Pekerjaan Ayah</span>
                  <span className="font-bold text-slate-700">{parentsData.fatherOccupation}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold block">Nama Ibu</span>
                  <span className="font-black text-slate-800 text-sm block mt-0.5">
                    {parentsData.motherName}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200/60">
                  <span className="text-[11px] text-slate-400 font-semibold block">Pekerjaan Ibu</span>
                  <span className="font-bold text-slate-700">{parentsData.motherOccupation}</span>
                </div>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0 border border-rose-100">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 font-semibold block">No. Telepon Darurat (Orang Tua)</span>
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
                  <span className="text-[11px] text-slate-400 font-semibold block">Alamat Tinggal Orang Tua</span>
                  <span className="font-semibold text-slate-700 leading-relaxed text-xs block mt-0.5">
                    {parentsData.parentsAddress}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LOGOUT / KELUAR BUTTON MODULE */}
        <div className="pt-4">
          <button
            onClick={handleLogout}
            className="w-full py-3.5 px-5 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 active:scale-[0.98] text-rose-600 font-extrabold rounded-2xl shadow-xs transition-all flex items-center justify-center space-x-2 cursor-pointer group"
          >
            <LogOut className="w-5 h-5 text-rose-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>Keluar dari Akun (Logout)</span>
          </button>
        </div>
      </div>
      
      <MobileDock />
    </div>
  );
}
