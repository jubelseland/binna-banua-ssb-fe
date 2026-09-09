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
  Briefcase,
  Award,
  CreditCard,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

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
  defaultSection?: "career" | "biodata" | "contact";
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

const SPECIALIZATIONS = [
  "Pelatih Utama",
  "Pelatih Kepala",
  "Pelatih Fisik",
  "Pelatih Kiper",
  "Pelatih Teknik & Taktik",
  "Asisten Pelatih",
  "Pelatih Usia Dini (Grassroots)",
];

const LICENSES = [
  "Lisensi C AFC",
  "Lisensi B AFC",
  "Lisensi A AFC",
  "Lisensi AFC Pro",
  "Lisensi D Nasional PSSI",
  "Lisensi Kepelatihan Grassroots",
];

export function EditCoachProfileModal({
  isOpen,
  onClose,
  initialData,
  onSave,
  defaultSection = "biodata",
}: EditCoachProfileModalProps) {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState<"biodata" | "career" | "contact">(defaultSection);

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
    specialization: "Pelatih Utama",
    license: "Lisensi C AFC",
    griisId: "",
    joinDate: "",
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveSubTab(defaultSection);

      let normGender = "Laki-laki";
      const g = (initialData.gender || "").toLowerCase();
      if (g === "female" || g === "p" || g.includes("perempuan")) {
        normGender = "Perempuan";
      }

      // Normalisasi tanggal lahir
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

      setFormData({
        fullName: initialData.fullName || "",
        nickname: initialData.nickname || "",
        gender: normGender,
        birthPlace: initialData.birthPlace || "",
        birthDate: dateVal,
        religion: initialData.religion || "Islam",
        nik: initialData.nik || "",
        phone: initialData.phone || "",
        email: initialData.email || "",
        address: initialData.address || "",
        specialization: initialData.specialization || "Pelatih Utama",
        license: initialData.license || "Lisensi C AFC",
        griisId: initialData.griisId || "",
        joinDate: initialData.joinDate || "",
      });
    }
  }, [isOpen, initialData, defaultSection]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error("Gagal menyimpan profil pelatih:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex justify-center pointer-events-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Sheet Container: match max-w-md mobile view */}
      <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10">
        <div
          className="bg-white w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.25)] border-t border-slate-100 max-h-[90vh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Modal Header */}
          <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <Pencil className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                  Edit Profil Pelatih
                </h2>
                <p className="text-xs text-slate-400 font-medium">
                  Perbarui biodata diri, karir, dan kontak pelatih
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center border-b border-slate-100 px-5 pt-2 pb-0 bg-slate-50/70 gap-2 shrink-0 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveSubTab("biodata")}
              className={`pb-2.5 px-3 text-xs font-bold transition-all relative border-b-2 cursor-pointer shrink-0 ${
                activeSubTab === "biodata"
                  ? "text-sky-600 border-sky-500"
                  : "text-slate-500 border-transparent hover:text-slate-800"
              }`}
            >
              Biodata Diri
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab("career")}
              className={`pb-2.5 px-3 text-xs font-bold transition-all relative border-b-2 cursor-pointer shrink-0 ${
                activeSubTab === "career"
                  ? "text-sky-600 border-sky-500"
                  : "text-slate-500 border-transparent hover:text-slate-800"
              }`}
            >
              Data Karir & Lisensi
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab("contact")}
              className={`pb-2.5 px-3 text-xs font-bold transition-all relative border-b-2 cursor-pointer shrink-0 ${
                activeSubTab === "contact"
                  ? "text-sky-600 border-sky-500"
                  : "text-slate-500 border-transparent hover:text-slate-800"
              }`}
            >
              Kontak & Alamat
            </button>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
              
              {/* TAB 1: BIODATA DIRI */}
              {activeSubTab === "biodata" && (
                <div className="space-y-3.5 animate-in fade-in duration-150">
                  {/* Nama Lengkap */}
                  <div>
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
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                    />
                  </div>

                  {/* Nama Panggilan */}
                  <div>
                    <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Nama Panggilan</span>
                    </label>
                    <input
                      type="text"
                      value={formData.nickname}
                      onChange={(e) => setFormData((prev) => ({ ...prev, nickname: e.target.value }))}
                      placeholder="Contoh: Coach Agim"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                    />
                  </div>

                  {/* Jenis Kelamin */}
                  <div>
                    <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                      <Users className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Jenis Kelamin</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, gender: "Laki-laki" }))}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 border transition-all cursor-pointer ${
                          formData.gender === "Laki-laki" || formData.gender === "male"
                            ? "bg-sky-500 text-white border-sky-500 shadow-sm shadow-sky-500/25"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <span>Laki-laki</span>
                        {(formData.gender === "Laki-laki" || formData.gender === "male") && (
                          <CheckCircle2 className="w-3.5 h-3.5 ml-1" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, gender: "Perempuan" }))}
                        className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 border transition-all cursor-pointer ${
                          formData.gender === "Perempuan" || formData.gender === "female"
                            ? "bg-sky-500 text-white border-sky-500 shadow-sm shadow-sky-500/25"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        <span>Perempuan</span>
                        {(formData.gender === "Perempuan" || formData.gender === "female") && (
                          <CheckCircle2 className="w-3.5 h-3.5 ml-1" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Tempat & Tanggal Lahir */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-500" />
                        <span>Tempat Lahir</span>
                      </label>
                      <input
                        type="text"
                        value={formData.birthPlace}
                        onChange={(e) => setFormData((prev) => ({ ...prev, birthPlace: e.target.value }))}
                        placeholder="Contoh: Jakarta"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                        <Calendar className="w-3.5 h-3.5 text-sky-500" />
                        <span>Tanggal Lahir</span>
                      </label>
                      <input
                        type="date"
                        value={formData.birthDate}
                        onChange={(e) => setFormData((prev) => ({ ...prev, birthDate: e.target.value }))}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Agama & NIK */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                        <Heart className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Agama</span>
                      </label>
                      <select
                        value={formData.religion}
                        onChange={(e) => setFormData((prev) => ({ ...prev, religion: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden cursor-pointer"
                      >
                        {RELIGIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                        <span>NIK (KTP)</span>
                      </label>
                      <input
                        type="text"
                        maxLength={16}
                        value={formData.nik}
                        onChange={(e) => setFormData((prev) => ({ ...prev, nik: e.target.value.replace(/\D/g, "") }))}
                        placeholder="16 Digit NIK"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-mono font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: DATA KARIR & LISENSI */}
              {activeSubTab === "career" && (
                <div className="space-y-3.5 animate-in fade-in duration-150">
                  {/* Spesialisasi */}
                  <div>
                    <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-sky-500" />
                      <span>Spesialisasi Pelatih</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.specialization}
                      onChange={(e) => setFormData((prev) => ({ ...prev, specialization: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden cursor-pointer"
                    >
                      {SPECIALIZATIONS.map((spec) => (
                        <option key={spec} value={spec}>
                          {spec}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Lisensi Kepelatihan */}
                  <div>
                    <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      <span>Lisensi Kepelatihan</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.license}
                      onChange={(e) => setFormData((prev) => ({ ...prev, license: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden cursor-pointer"
                    >
                      {LICENSES.map((lic) => (
                        <option key={lic} value={lic}>
                          {lic}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* ID GRIIS & Tanggal Bergabung */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
                        <span>ID GRIIS Pelatih</span>
                      </label>
                      <input
                        type="text"
                        value={formData.griisId}
                        onChange={(e) => setFormData((prev) => ({ ...prev, griisId: e.target.value }))}
                        placeholder="Contoh: P-17061800"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-mono font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Mulai Bergabung</span>
                      </label>
                      <input
                        type="text"
                        value={formData.joinDate}
                        onChange={(e) => setFormData((prev) => ({ ...prev, joinDate: e.target.value }))}
                        placeholder="Contoh: 2022 atau 15-Agu-2022"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: KONTAK & ALAMAT */}
              {activeSubTab === "contact" && (
                <div className="space-y-3.5 animate-in fade-in duration-150">
                  {/* Nomor Telepon / WhatsApp */}
                  <div>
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
                      placeholder="08123456789"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                      <Mail className="w-3.5 h-3.5 text-sky-500" />
                      <span>Email Resmi</span>
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="pelatih@ssb-binnabanua.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden"
                    />
                  </div>

                  {/* Alamat Domisili */}
                  <div>
                    <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      <span>Alamat Tempat Tinggal</span>
                    </label>
                    <textarea
                      rows={3}
                      value={formData.address}
                      onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                      placeholder="Alamat lengkap domisili saat ini..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden resize-none"
                    />
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 border-t border-slate-100 bg-white flex items-center space-x-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white text-xs font-bold transition-all shadow-md shadow-sky-600/25 flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <span>Simpan Perubahan</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
