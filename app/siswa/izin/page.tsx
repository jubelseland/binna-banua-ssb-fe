"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  FileText,
  Info,
  XCircle,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  CloudUpload,
  Paperclip,
  Check,
  X,
  Image as ImageIcon,
import {
  Download,
} from "lucide-react";
import { IzinCard, IzinRecord } from "@/components/cards/IzinCard";
import { useTranslation } from "@/store/i18n-store";

interface LeaveRecord {
  id: string;
  type: "SAKIT" | "IZIN";
  duration: number;
  dateStr: string;
  reason: string;
  attachmentName: string;
  imageUrl: string;
  status: "pending" | "approved" | "rejected";
  approver: string;
}

export default function StudentLeaveRequestPage() {
  const router = useRouter();
  const { t } = useTranslation();

  // STATE: Navigasi Antar View (Daftar vs Form Pengajuan)
  const [currentView, setCurrentView] = useState<"list" | "form">("list");

  // STATE: Modal Lihat Bukti Foto Surat
  const [previewItem, setPreviewItem] = useState<{ title: string; image: string } | null>(null);

  // STATE: Daftar Riwayat Pengajuan Izin
  const [records, setRecords] = useState<LeaveRecord[]>([
    {
      id: "leave-1",
      type: "IZIN",
      duration: 1,
      dateStr: "1 Jul 2026 — 1 Jul 2026",
      reason: "ada lah urusan pokonya (acara keluarga mendesak)",
      attachmentName: "Surat_Izin_OrangTua_Imanda.jpg",
      imageUrl: "/surat_izin.png",
      status: "pending",
      approver: "Coach Budi Santosa (Pelatih Kepala U-17)",
    },
    {
      id: "leave-2",
      type: "SAKIT",
      duration: 2,
      dateStr: "25 Jun 2026 — 26 Jun 2026",
      reason: "Demam tinggi paska bertanding di kejuaraan Cibinong",
      attachmentName: "Surat_Dokter_RSUD_Depok.png",
      imageUrl: "/surat_dokter.png",
      status: "approved",
      approver: "Coach Budi Santosa & Admin SSB",
    },
    {
      id: "leave-3",
      type: "SAKIT",
      duration: 1,
      dateStr: "15 Jun 2026 — 15 Jun 2026",
      reason: "Pemulihan cedera ringan pada pergelangan kaki kanan",
      attachmentName: "Diagnosa_Fisioterapi_Klinik.jpg",
      imageUrl: "/surat_dokter.png",
      status: "approved",
      approver: "Coach Budi Santosa",
    },
  ]);

  // STATE: FORM INPUT
  const [formType, setFormType] = useState<"SAKIT" | "IZIN">("SAKIT");
  const [startDate, setStartDate] = useState<string>("2026-08-05");
  const [endDate, setEndDate] = useState<string>("2026-08-05");
  const [reason, setReason] = useState<string>("");
  const [attachment, setAttachment] = useState<string | null>(null);

  // Perhitungan otomatis dari state riwayat
  const sakitCount = records.filter((r) => r.type === "SAKIT").reduce((acc, curr) => acc + curr.duration, 0);
  const izinCount = records.filter((r) => r.type === "IZIN").reduce((acc, curr) => acc + curr.duration, 0);
  const alphaCount = 0; // Pemain disiplin

  // Fungsi pilih file
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAttachment(file.name);
      toast.success("Foto bukti terisi!", { description: file.name });
    }
  };

  // Fungsi cepat gunakan contoh file (untuk testing/demo)
  const handleUseSampleFile = () => {
    const defaultName = formType === "SAKIT" ? "Surat_Diagnosa_Dokter_RS_Hermina.png" : "Surat_Izin_Resmi_OrangTua.jpg";
    setAttachment(defaultName);
    toast.success("Bukti foto tersemat (Sampel)!", { description: defaultName });
  };

  // Submit Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!reason.trim()) {
      toast.error(t("student_leave_toast_err_reason"), {
        description: t("student_leave_toast_err_reason_desc"),
      });
      return;
    }

    if (!attachment) {
      toast.error(t("student_leave_toast_err_doc"), {
        description: t("student_leave_toast_err_doc_desc"),
      });
      return;
    }

    // Buat format tampilan tanggal
    const formatIndo = (dStr: string) => {
      try {
        const parts = dStr.split("-");
        if (parts.length === 3) {
          const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
          return `${parseInt(parts[2], 10)} ${months[parseInt(parts[1], 10) - 1]} ${parts[0]}`;
        }
      } catch (err) {}
      return dStr;
    };

    const dateDisplay = `${formatIndo(startDate)} — ${formatIndo(endDate)}`;

    const newRecord: LeaveRecord = {
      id: `leave-${Date.now()}`,
      type: formType,
      duration: startDate === endDate ? 1 : 2,
      dateStr: dateDisplay,
      reason: reason.trim(),
      attachmentName: attachment,
      imageUrl: formType === "SAKIT" ? "/surat_dokter.png" : "/surat_izin.png",
      status: "pending",
      approver: "Coach Budi Santosa (Pelatih Kepala U-17)",
    };

    setRecords([newRecord, ...records]);
    setReason("");
    setAttachment(null);
    setCurrentView("list");

    toast.success(t("student_leave_toast_success"), {
      description: `${t("student_leave_toast_success_desc1")} ${formType} ${t("student_leave_toast_success_desc2")}`,
      duration: 3500,
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-32 select-none font-sans">
      {/* HEADER TOP BAR - CLEAN (SATU TITLE SAJA) */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-2xs border-b border-slate-100 flex items-center justify-between transition-all">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => (currentView === "form" ? setCurrentView("list") : router.push("/siswa/dashboard"))}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-2xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              {currentView === "list" ? t("student_leave_title_list") : t("student_leave_title_form")}
            </h1>
          </div>
        </div>
      </div>

      {/* VIEW 1: DAFTAR KETIDAKHADIRAN & RIWAYAT */}
      {currentView === "list" && (
        <div className="px-4 sm:px-5 pt-5 space-y-5 animate-in fade-in duration-200 max-w-xl mx-auto w-full">
          {/* 3 KARTU STATISTIK ATAS - UKURAN LEBIH RINGKAS & PROPORSI CEPAT */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {/* SAKIT */}
            <div className="bg-white p-3.5 rounded-2xl shadow-2xs border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-lg sm:text-xl font-black text-slate-900 block leading-tight">
                  {sakitCount}
                </span>
                <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mt-0.5 block">
                  {t("leave_type_sick")}
                </span>
              </div>
              <div className="w-8 h-8 rounded-xl bg-sky-50 flex items-center justify-center text-sky-500 shrink-0">
                <FileText className="w-4 h-4" />
              </div>
            </div>

            {/* IZIN */}
            <div className="bg-white p-3.5 rounded-2xl shadow-2xs border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-lg sm:text-xl font-black text-slate-900 block leading-tight">
                  {izinCount}
                </span>
                <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mt-0.5 block">
                  {t("leave_type_permit")}
                </span>
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500 shrink-0">
                <Info className="w-4 h-4" />
              </div>
            </div>

            {/* ALPHA */}
            <div className="bg-white p-3.5 rounded-2xl shadow-2xs border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-lg sm:text-xl font-black text-slate-900 block leading-tight">
                  {alphaCount}
                </span>
                <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mt-0.5 block">
                  {t("leave_type_alpha")}
                </span>
              </div>
              <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-500 shrink-0">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* TOMBOL BANNER AJUKAN KETIDAKHADIRAN - KOMPAK DAN TIDAK MEMAKAN TEMPAT */}
          <div
            onClick={() => setCurrentView("form")}
            className="bg-slate-900 hover:bg-slate-800 active:scale-[0.99] transition-all duration-200 rounded-2xl p-4 sm:p-4.5 text-white shadow-md flex items-center justify-between cursor-pointer group border border-slate-800"
          >
            <div>
              <h2 className="text-sm font-bold text-white group-hover:text-sky-300 transition-colors">
                {t("student_leave_apply_btn")}
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5 font-light">
                {t("student_leave_apply_desc")}
              </p>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-800 group-hover:bg-sky-600 flex items-center justify-center text-white transition-all duration-200 shadow-inner shrink-0 ml-2.5">
              <Plus className="w-5 h-5" />
            </div>
          </div>

          {/* SECTION RIWAYAT PENGAJUAN */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-sm font-bold text-slate-800">
                {t("student_leave_history_title")}
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                {t("student_leave_history_total")}: {records.length} {t("student_leave_history_archive")}
              </span>
            </div>

            {records.length === 0 ? (
              <div className="bg-white rounded-2xl p-7 text-center border border-slate-100 text-slate-400 shadow-2xs">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-xs font-medium">{t("student_leave_history_empty")}</p>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-3.5">
                {records.map((item) => (
                  <IzinCard 
                    key={item.id} 
                    data={item as IzinRecord} 
                    onPreviewImage={(title, image) => {
                      setPreviewItem({ title, image });
                    }} 
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: FORM PENGAJUAN */}
      {currentView === "form" && (
        <div className="px-4 sm:px-5 pt-4 space-y-5 animate-in slide-in-from-right duration-200 max-w-xl mx-auto w-full">
          {/* BANNER INFORMASI BROADCAST OTOMATIS */}
          <div className="bg-sky-50 border border-sky-100 rounded-2xl p-4 text-sky-950 flex space-x-3 shadow-2xs">
            <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs leading-relaxed">
              <h4 className="font-bold text-sky-900 text-xs">
                {t("student_leave_form_broadcast_title")}
              </h4>
              <p className="text-slate-600 text-[11px]">
                {t("student_leave_form_broadcast_desc1")} <strong className="text-slate-800 font-semibold">{t("student_leave_form_broadcast_desc2")}</strong> {t("student_leave_form_broadcast_desc3")}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* PILIHAN SAKIT / IZIN */}
            <div>
              <label className="text-xs font-bold text-slate-600 ml-1 mb-1.5 block">
                {t("student_leave_form_cat_label")}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormType("SAKIT")}
                  className={`py-3 sm:py-3.5 px-3 rounded-xl font-bold text-xs transition-all flex flex-col items-center justify-center border-2 cursor-pointer ${
                    formType === "SAKIT"
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-sm">{t("leave_type_sick")}</span>
                  <span className={`text-[9px] uppercase font-semibold mt-0.5 ${formType === "SAKIT" ? "text-sky-300" : "text-slate-400"}`}>
                    {t("student_leave_form_cat_sick_desc")}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFormType("IZIN")}
                  className={`py-3 sm:py-3.5 px-3 rounded-xl font-bold text-xs transition-all flex flex-col items-center justify-center border-2 cursor-pointer ${
                    formType === "IZIN"
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-sm">{t("leave_type_permit")}</span>
                  <span className={`text-[9px] uppercase font-semibold mt-0.5 ${formType === "IZIN" ? "text-amber-300" : "text-slate-400"}`}>
                    {t("student_leave_form_cat_permit_desc")}
                  </span>
                </button>
              </div>
            </div>

            {/* TANGGAL RENTANG */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-600 ml-1 mb-1 block">
                  {t("student_leave_form_date_from")}
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-500/20 shadow-2xs transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 ml-1 mb-1 block">
                  {t("student_leave_form_date_to")}
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-500/20 shadow-2xs transition-all"
                    required
                  />
                </div>
              </div>
            </div>

            {/* KETERANGAN / ALASAN */}
            <div>
              <label className="text-[11px] font-bold text-slate-600 ml-1 mb-1 block">
                {t("student_leave_form_reason")}
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  formType === "SAKIT"
                    ? t("student_leave_form_reason_ph_sick")
                    : t("student_leave_form_reason_ph_permit")
                }
                className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 font-normal focus:outline-none focus:border-sky-600 focus:ring-1 focus:ring-sky-500/20 shadow-2xs transition-all resize-none leading-relaxed"
                required
              />
            </div>

            {/* UPLOAD BUKTI SURAT */}
            <div>
              <label className="text-[11px] font-bold text-slate-600 ml-1 mb-1 block">
                {t("student_leave_form_doc_label")} {formType === "SAKIT" ? t("student_leave_form_doc_doctor") : t("student_leave_form_doc_permit")} <span className="font-normal text-slate-400">{t("student_leave_form_doc_format")}</span>
              </label>

              <input
                type="file"
                id="file-upload-input"
                onChange={handleFileSelect}
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png"
              />

              {!attachment ? (
                <div className="bg-slate-50/80 border border-dashed border-slate-300 hover:border-sky-500 rounded-xl p-5 text-center transition-all">
                  <label
                    htmlFor="file-upload-input"
                    className="cursor-pointer flex flex-col items-center justify-center block group"
                  >
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-sky-500 shadow-2xs mb-2 group-hover:scale-110 transition-transform">
                      <CloudUpload className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-sky-600 group-hover:text-sky-700 block">
                      {t("student_leave_form_doc_tap")}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      {t("student_leave_form_doc_hint")}
                    </span>
                  </label>

                  {/* Tombol demonstrasi cepat */}
                  <div className="mt-3.5 pt-3 border-t border-slate-200/80 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={handleUseSampleFile}
                      className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline decoration-slate-400 underline-offset-4 cursor-pointer"
                    >
                      {t("student_leave_form_doc_sample")}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl p-3 sm:p-3.5 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center space-x-2.5 overflow-hidden">
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                      <ImageIcon className="w-4.5 h-4.5" />
                    </div>
                    <div className="overflow-hidden">
                      <span className="text-xs font-bold text-emerald-950 block truncate">
                        {attachment}
                      </span>
                      <span className="text-[10px] text-emerald-700 flex items-center font-medium mt-0.5">
                        <Check className="w-3 h-3 mr-1" /> {t("student_leave_form_doc_ready")}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    className="text-[11px] font-semibold bg-white hover:bg-rose-50 text-rose-600 px-2.5 py-1 rounded-lg border border-rose-200 transition-colors shadow-2xs shrink-0 ml-2 cursor-pointer"
                  >
                    {t("student_leave_form_doc_change")}
                  </button>
                </div>
              )}
            </div>

            {/* TOMBOL KIRIM PERMOHONAN */}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-bold rounded-xl py-3 shadow-md transition-all flex items-center justify-center space-x-1.5 cursor-pointer text-xs"
              >
                <span>{t("student_leave_form_submit")}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PREVIEW FOTO BUKTI / SURAT DOKTER (MEMERAGAKAN GAMBAR ASLI) */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200 text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2 overflow-hidden">
                <ImageIcon className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800 truncate">
                  {previewItem.title}
                </span>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="w-7 h-7 rounded-full bg-slate-200/70 hover:bg-slate-300/80 flex items-center justify-center text-slate-700 transition-colors cursor-pointer shrink-0 ml-2"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {/* Tampilan Foto Bukti Asli */}
            <div className="bg-slate-900/5 relative">
              <img
                src={previewItem.image}
                alt="Foto Bukti Surat Dokter"
                className="w-full max-h-[380px] object-contain block mx-auto border-b border-slate-100"
              />
              <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold px-2 py-1 rounded-md">
                ✔ Gambar Original Terverifikasi
              </div>
            </div>

            {/* Modal Footer Info */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                <span className="text-slate-500 font-medium">{t("student_leave_modal_status")}</span>
                <span className="font-bold text-emerald-600 flex items-center">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> {t("student_leave_modal_verified")}
                </span>
              </div>

              <button
                onClick={() => {
                  toast.success("Foto surat berhasil disimpan ke galeri perangkat!", {
                    description: previewItem.title,
                  });
                }}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl py-2.5 text-xs shadow-sm transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                <span>{t("student_leave_modal_download")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
