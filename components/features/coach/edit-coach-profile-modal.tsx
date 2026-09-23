"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  User,
  Sparkles,
  MapPin,
  Calendar,
  Heart,
  Users,
  Loader2,
  CheckCircle2,
  Pencil,
  Phone,
  CreditCard,
  Mail,
  ChevronDown,
  Lock,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { useModalScrollLock } from "@/lib/hooks/use-modal-scroll-lock";

export interface CoachProfileFormData {
  fullName: string;
  nickname: string;
  gender: "male" | "female" | "Laki-laki" | "Perempuan" | string;
  birthPlace: string;
  birthDate: string; // YYYY-MM-DD
  religion: string;
  nik: string;
  phone: string;
  email: string;
  address: string;
  specialization: string;
  license: string;
  griisId: string;
  joinDate: string;
}

interface EditCoachProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData: Partial<CoachProfileFormData>;
  onSave: (data: CoachProfileFormData) => Promise<void> | void;
  defaultSection?: string;
  isStaff?: boolean;
}

const RELIGIONS = [
  "Islam",
  "Kristen Protestan",
  "Katolik",
  "Hindu",
  "Buddha",
  "Konghucu",
  "Lainnya",
];

function formatDateDisplay(dateStr?: string) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    const months = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
    ];
    const mIdx = parseInt(month, 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      return `${parseInt(day, 10)} ${months[mIdx]} ${year}`;
    }
    return `${day}/${month}/${year}`;
  }
  return dateStr;
}

export function EditCoachProfileModal({
  isOpen,
  onClose,
  initialData,
  onSave,
  isStaff = false,
}: EditCoachProfileModalProps) {
  const { t } = useTranslation();
  useModalScrollLock(isOpen);

  const [formData, setFormData] = useState<CoachProfileFormData>({
    fullName: "",
    nickname: "",
    gender: "Laki-laki",
    birthPlace: "",
    birthDate: "",
    religion: "Islam",
    nik: "",
    phone: "",
    email: "",
    address: "",
    specialization: "Aktif",
    license: "Lisensi C AFC",
    griisId: "",
    joinDate: "",
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      let normGender = "Laki-laki";
      const g = (initialData.gender || "").toLowerCase();
      if (g === "female" || g === "p" || g.includes("perempuan")) {
        normGender = "Perempuan";
      }

      // Normalisasi format tanggal lahir
      let dateVal = "";
      if (initialData.birthDate && initialData.birthDate !== "-") {
        const d = new Date(initialData.birthDate);
        if (!isNaN(d.getTime())) {
          dateVal = d.toISOString().split("T")[0];
        } else {
          const match = initialData.birthDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
          if (match) {
            dateVal = initialData.birthDate;
          }
        }
      }

      // Normalisasi format tanggal masuk / bergabung
      let joinVal = "";
      if (initialData.joinDate && initialData.joinDate !== "-") {
        const d = new Date(initialData.joinDate);
        if (!isNaN(d.getTime())) {
          joinVal = d.toISOString().split("T")[0];
        } else {
          const match = initialData.joinDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
          if (match) {
            joinVal = initialData.joinDate;
          }
        }
      }

      const sanitizeInit = (val?: string) => {
        if (!val || val.trim() === "-" || val.trim() === "null" || val.trim() === "undefined") return "";
        return val.trim();
      };

      const initReligion = sanitizeInit(initialData.religion);
      const validReligion = RELIGIONS.includes(initReligion) ? initReligion : "Islam";

      setFormData({
        fullName: sanitizeInit(initialData.fullName),
        nickname: sanitizeInit(initialData.nickname),
        gender: normGender,
        birthPlace: sanitizeInit(initialData.birthPlace),
        birthDate: dateVal,
        religion: validReligion,
        nik: sanitizeInit(initialData.nik),
        phone: sanitizeInit(initialData.phone),
        email: sanitizeInit(initialData.email),
        address: sanitizeInit(initialData.address),
        specialization: initialData.specialization === "Tidak Aktif" ? "Tidak Aktif" : "Aktif",
        license: sanitizeInit(initialData.license) || "DEV-LIC-001",
        griisId: sanitizeInit(initialData.griisId),
        joinDate: joinVal,
      });
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  // Hitung perkiraan usia otomatis
  let calculatedAge: number | null = null;
  if (formData.birthDate) {
    const birth = new Date(formData.birthDate);
    if (!isNaN(birth.getTime())) {
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      if (age >= 0 && age < 120) {
        calculatedAge = age;
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error: any) {
      console.warn("Gagal menyimpan profil:", error?.message || String(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-coach-modal-title"
      data-no-pull-refresh="true"
      className="fixed inset-0 z-[80] flex justify-center pointer-events-auto overflow-x-hidden touch-none"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 touch-none overscroll-none"
        onClick={onClose}
        onTouchMove={(e) => e.preventDefault()}
      />

      {/* PWA Shell Container: aligns with max-w-md bottom sheet drawer */}
      <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10 overflow-x-hidden">
        <div
          className="bg-white w-full max-w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.2)] border-t border-slate-100 max-h-[90dvh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle Bar */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Modal Header */}
          <div className="px-5 pt-3.5 pb-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white min-w-0">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <Pencil className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 id="edit-coach-modal-title" className="text-base font-extrabold text-slate-800 tracking-tight truncate">
                  {isStaff ? "Edit Profil Pegawai" : "Edit Profil Pelatih"}
                </h2>
                <p className="text-xs text-slate-400 font-medium leading-normal">
                  {isStaff
                    ? "Perbarui biodata dan kontak akun pegawai"
                    : "Perbarui biodata pribadi dan informasi kontak"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form Content - Unified single scrollable form with touch containment */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden w-full max-w-full min-w-0">
            <div className="overflow-y-auto overflow-x-hidden px-5 py-4 space-y-3.5 flex-1 w-full max-w-full touch-pan-y overscroll-contain min-w-0">
              
              {/* Info Banner untuk Pegawai */}
              {isStaff && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2.5">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium">Field berwarna abu-abu dikunci oleh sistem dan tidak dapat diubah.</span>
                </div>
              )}

              {/* Nama Lengkap */}
              <div className="w-full min-w-0 max-w-full">
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <User className="w-3.5 h-3.5 text-sky-500" />
                  <span>Nama Lengkap</span>
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
                  placeholder="Masukkan nama lengkap beserta gelar"
                  className="w-full max-w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden min-w-0 box-border"
                />
              </div>

              {/* Nama Panggilan */}
              <div className="w-full min-w-0 max-w-full">
                <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                  <span className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Nama Panggilan</span>
                  </span>
                  {isStaff && (
                    <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-md shrink-0">
                      <Lock className="w-2.5 h-2.5" /> Tidak dapat diubah
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  disabled={isStaff}
                  value={formData.nickname}
                  onChange={(e) => setFormData((prev) => ({ ...prev, nickname: e.target.value }))}
                  placeholder={isStaff ? "-" : "Contoh: Coach Agim"}
                  className={`w-full max-w-full h-11 px-3.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all outline-hidden min-w-0 box-border ${
                    isStaff
                      ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none placeholder:text-slate-400"
                      : "bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15"
                  }`}
                />
              </div>

              {/* Jenis Kelamin */}
              <div className="w-full min-w-0 max-w-full">
                <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                  <span className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                    <Users className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Jenis Kelamin</span>
                  </span>
                  {isStaff && (
                    <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-md shrink-0">
                      <Lock className="w-2.5 h-2.5" /> Tidak dapat diubah
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5 w-full max-w-full">
                  <button
                    type="button"
                    disabled={isStaff}
                    onClick={() => !isStaff && setFormData((prev) => ({ ...prev, gender: "Laki-laki" }))}
                    className={`h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 border transition-all box-border ${
                      isStaff
                        ? (formData.gender === "Laki-laki" || formData.gender === "male")
                          ? "bg-slate-200 text-slate-600 border-slate-300 cursor-not-allowed select-none"
                          : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none opacity-60"
                        : (formData.gender === "Laki-laki" || formData.gender === "male")
                          ? "bg-sky-500 text-white border-sky-500 shadow-sm shadow-sky-500/25 cursor-pointer"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    }`}
                  >
                    <span>Laki-laki</span>
                    {(formData.gender === "Laki-laki" || formData.gender === "male") && (
                      <CheckCircle2 className="w-3.5 h-3.5 ml-1" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isStaff}
                    onClick={() => !isStaff && setFormData((prev) => ({ ...prev, gender: "Perempuan" }))}
                    className={`h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 border transition-all box-border ${
                      isStaff
                        ? (formData.gender === "Perempuan" || formData.gender === "female")
                          ? "bg-slate-200 text-slate-600 border-slate-300 cursor-not-allowed select-none"
                          : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none opacity-60"
                        : (formData.gender === "Perempuan" || formData.gender === "female")
                          ? "bg-sky-500 text-white border-sky-500 shadow-sm shadow-sky-500/25 cursor-pointer"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    }`}
                  >
                    <span>Perempuan</span>
                    {(formData.gender === "Perempuan" || formData.gender === "female") && (
                      <CheckCircle2 className="w-3.5 h-3.5 ml-1" />
                    )}
                  </button>
                </div>
              </div>

              {/* Tempat Lahir */}
              <div className="w-full min-w-0 max-w-full">
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>Tempat Lahir</span>
                </label>
                <input
                  type="text"
                  value={formData.birthPlace}
                  onChange={(e) => setFormData((prev) => ({ ...prev, birthPlace: e.target.value }))}
                  placeholder="Contoh: Jakarta"
                  className="w-full max-w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden min-w-0 box-border"
                />
              </div>

              {/* Tanggal Lahir */}
              <div className="w-full min-w-0 max-w-full">
                <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                  <span className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                    <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Tanggal Lahir</span>
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {calculatedAge !== null && (
                      <span className="text-[11px] font-black text-sky-700 bg-sky-50 border border-sky-200/70 px-2 py-0.5 rounded-md shadow-2xs">
                        {calculatedAge} {t("profile_years")}
                      </span>
                    )}
                    {isStaff && (
                      <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-md">
                        <Lock className="w-2.5 h-2.5" /> Tidak dapat diubah
                      </span>
                    )}
                  </div>
                </div>
                <div
                  className={`relative flex items-center justify-between w-full max-w-full h-11 px-3.5 rounded-xl border transition-all overflow-hidden box-border ${
                    isStaff
                      ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none"
                      : "bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/15 cursor-pointer"
                  }`}
                >
                  <span
                    className={`text-xs sm:text-sm select-none truncate ${
                      formData.birthDate
                        ? isStaff
                          ? "font-semibold text-slate-500"
                          : "font-semibold text-slate-800"
                        : "font-normal text-slate-400"
                    }`}
                  >
                    {formData.birthDate ? formatDateDisplay(formData.birthDate) : "Pilih tanggal lahir"}
                  </span>
                  <Calendar className="w-4 h-4 text-emerald-500 shrink-0 pointer-events-none" />
                  {!isStaff && (
                    <input
                      type="date"
                      value={formData.birthDate}
                      onChange={(e) => setFormData((prev) => ({ ...prev, birthDate: e.target.value }))}
                      onClick={(e) => e.currentTarget.showPicker?.()}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 [color-scheme:light]"
                    />
                  )}
                </div>
              </div>

              {/* Tanggal Masuk (Bergabung) */}
              <div className="w-full min-w-0 max-w-full">
                <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                  <span className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                    <Calendar className="w-3.5 h-3.5 text-sky-500" />
                    <span>Tanggal Masuk (Bergabung)</span>
                  </span>
                  {isStaff && (
                    <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-md shrink-0">
                      <Lock className="w-2.5 h-2.5" /> Tidak dapat diubah
                    </span>
                  )}
                </div>
                <div
                  className={`relative flex items-center justify-between w-full max-w-full h-11 px-3.5 rounded-xl border transition-all overflow-hidden box-border ${
                    isStaff
                      ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none"
                      : "bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/15 cursor-pointer"
                  }`}
                >
                  <span
                    className={`text-xs sm:text-sm select-none truncate ${
                      formData.joinDate
                        ? isStaff
                          ? "font-semibold text-slate-500"
                          : "font-semibold text-slate-800"
                        : "font-normal text-slate-400"
                    }`}
                  >
                    {formData.joinDate ? formatDateDisplay(formData.joinDate) : "Pilih tanggal bergabung"}
                  </span>
                  <Calendar className="w-4 h-4 text-sky-500 shrink-0 pointer-events-none" />
                  {!isStaff && (
                    <input
                      type="date"
                      value={formData.joinDate}
                      onChange={(e) => setFormData((prev) => ({ ...prev, joinDate: e.target.value }))}
                      onClick={(e) => e.currentTarget.showPicker?.()}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 [color-scheme:light]"
                    />
                  )}
                </div>
              </div>

              {/* Pilihan Agama */}
              <div className="w-full min-w-0 max-w-full">
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <Heart className="w-3.5 h-3.5 text-red-500" />
                  <span>Agama</span>
                </label>
                <div className="relative w-full max-w-full">
                  <select
                    value={formData.religion}
                    onChange={(e) => setFormData((prev) => ({ ...prev, religion: e.target.value }))}
                    className="w-full max-w-full h-11 appearance-none px-3.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 transition-all outline-hidden cursor-pointer box-border"
                  >
                    {RELIGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Nomor Telepon / WhatsApp */}
              <div className="w-full min-w-0 max-w-full">
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Nomor Telepon / WhatsApp</span>
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="Contoh: 08123456789"
                  className="w-full max-w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden min-w-0 box-border"
                />
              </div>

              {/* Email Resmi */}
              <div className="w-full min-w-0 max-w-full">
                <div className="flex items-center justify-between gap-1.5 mb-1.5 flex-wrap">
                  <span className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                    <Mail className="w-3.5 h-3.5 text-sky-500" />
                    <span>Email Resmi</span>
                  </span>
                  {isStaff && (
                    <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-md shrink-0">
                      <Lock className="w-2.5 h-2.5" /> Tidak dapat diubah
                    </span>
                  )}
                </div>
                <input
                  type="email"
                  disabled={isStaff}
                  value={formData.email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder={isStaff ? "pegawai@ssb-binnabanua.com" : "pelatih@ssb-binnabanua.com"}
                  className={`w-full max-w-full h-11 px-3.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all outline-hidden min-w-0 box-border ${
                    isStaff
                      ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none placeholder:text-slate-400"
                      : "bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15"
                  }`}
                />
              </div>

              {/* Alamat Tempat Tinggal */}
              <div className="w-full min-w-0 max-w-full">
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-orange-500" />
                  <span>Alamat Tempat Tinggal</span>
                </label>
                <textarea
                  rows={3}
                  value={formData.address}
                  onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder={isStaff ? "Alamat lengkap tempat tinggal pegawai..." : "Alamat lengkap tempat tinggal pelatih..."}
                  className="w-full max-w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden resize-none min-w-0 min-h-[84px] leading-relaxed box-border"
                />
              </div>

              {/* Bottom breathing room spacer for smooth WebKit scrolling */}
              <div className="h-6 shrink-0" aria-hidden="true" />
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 sm:p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] border-t border-slate-100 bg-slate-50/90 flex items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={isLoading}
                onClick={onClose}
                className="flex-1 h-11 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center"
              >
                {t("profile_edit_cancel")}
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-2 h-11 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-sky-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t("profile_edit_saving")}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t("profile_edit_save")}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
