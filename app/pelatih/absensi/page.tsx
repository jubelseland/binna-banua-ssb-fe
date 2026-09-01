"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Search,
  CalendarDays,
  Users,
  CheckCircle2,
  AlertTriangle,
  FileText,
  XCircle,
  Save
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";

// Definisi Status Absensi
type AttendanceStatus = "Hadir" | "Sakit" | "Izin" | "Alpa" | null;

interface Student {
  id: string;
  name: string;
  nisn: string;
}

export default function TeacherAttendancePage() {
  const router = useRouter();
  const { t } = useTranslation();
  
  const [searchQuery, setSearchQuery] = useState("");
  // Menyimpan status tiap murid (id -> status)
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({});

  // DUMMY DATA MURID
  const students: Student[] = [
    { id: "std-1", name: "Andi Pratama", nisn: "002401001" },
    { id: "std-2", name: "Bima Arya", nisn: "002401002" },
    { id: "std-3", name: "Candra Wijaya", nisn: "002401003" },
    { id: "std-4", name: "Deni Sumargo", nisn: "002401004" },
    { id: "std-5", name: "Evan Dimas", nisn: "002401005" },
    { id: "std-6", name: "Feri Sandria", nisn: "002401006" },
  ];

  // Hitung jumlah Hadir dan Tidak Hadir
  const presentCount = Object.values(attendance).filter(status => status === "Hadir").length;
  const absentCount = Object.values(attendance).filter(status => status && status !== "Hadir").length;

  const filteredStudents = useMemo(() => {
    return students.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      s.nisn.includes(searchQuery)
    );
  }, [searchQuery]);

  const handleSetStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendance(prev => {
      // Toggle off jika diklik status yang sama
      if (prev[studentId] === status) {
        const newState = { ...prev };
        delete newState[studentId];
        return newState;
      }
      return { ...prev, [studentId]: status };
    });
  };

  const handleSave = () => {
    const unrecordedCount = students.length - Object.keys(attendance).length;
    if (unrecordedCount > 0) {
      toast.warning(`${t("coach_std_attendance_toast_unrecorded_1")} ${unrecordedCount} ${t("coach_std_attendance_toast_unrecorded_2")}`, {
        description: t("coach_std_attendance_toast_unrecorded_desc")
      });
      return;
    }
    toast.success(t("coach_std_attendance_toast_success"), { duration: 2000 });
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* 1. TACTICAL DARK HEADER */}
      <div className="relative bg-[#0D47A1] px-5 pt-8 pb-16 overflow-hidden shadow-lg border-b border-[#0D47A1]/50 rounded-b-[32px]">
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-blue-400/20 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center space-x-3.5 relative z-10 mb-6">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all shadow-sm cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">{t("coach_std_attendance_title")}</h1>
            <p className="text-[11px] text-blue-200 font-medium mt-0.5">{t("coach_std_attendance_desc")}</p>
          </div>
        </div>

        {/* Form Pemilihan Tanggal & Kelas (Glassmorphism) */}
        <div className="space-y-3 relative z-10">
          <div className="flex space-x-3">
            {/* Tanggal */}
            <div className="flex-1 bg-white/10 border border-white/20 rounded-2xl p-2.5 flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                <CalendarDays className="w-4 h-4 text-blue-100" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] text-blue-200 font-semibold uppercase tracking-wide">{t("coach_std_attendance_date_label")}</span>
                <span className="text-sm font-bold text-white leading-tight">27 Agu 2026</span>
              </div>
            </div>
            
            {/* Kelas */}
            <div className="flex-1 bg-white/10 border border-white/20 rounded-2xl p-2.5 flex items-center space-x-3">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                <Users className="w-4 h-4 text-blue-100" />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] text-blue-200 font-semibold uppercase tracking-wide">{t("coach_std_attendance_class_label")}</span>
                <span className="text-sm font-bold text-white leading-tight">KU-12 (Pagi)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUMMARY STATS (FLOATING PILLS) */}
      <div className="px-5 -mt-6 relative z-20 mb-6">
        <div className="flex items-center space-x-3">
          <div className="flex-1 bg-white rounded-2xl p-3 shadow-sm border border-slate-200/60 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t("coach_attendance_present")}</span>
              <span className="text-2xl font-black text-emerald-500 leading-none mt-1">{presentCount}</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>
          </div>
          <div className="flex-1 bg-white rounded-2xl p-3 shadow-sm border border-slate-200/60 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t("coach_std_attendance_absent_label")}</span>
              <span className="text-2xl font-black text-rose-500 leading-none mt-1">{absentCount}</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-rose-500" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. SEARCH BAR */}
      <div className="px-5 mb-5 relative">
        <div className="absolute inset-y-0 left-8 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-slate-400" />
        </div>
        <input
          type="text"
          placeholder={t("coach_std_attendance_search_ph")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3.5 bg-white border border-slate-200/80 rounded-2xl text-[13px] font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
        />
      </div>

      {/* 4. STUDENT LIST */}
      <div className="px-5 space-y-3">
        {filteredStudents.map((std) => {
          const currentStatus = attendance[std.id];
          
          return (
            <div key={std.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
              {/* Info Murid */}
              <div className="flex items-center space-x-3 mb-3.5">
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 font-bold flex items-center justify-center border border-blue-100 flex-shrink-0">
                  {std.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-[13px] font-bold text-slate-800 leading-tight">{std.name}</h3>
                  <span className="text-[10px] text-slate-500 font-medium">NISN: {std.nisn}</span>
                </div>
              </div>

              {/* Segmented Control untuk Status */}
              <div className="flex items-center space-x-2 bg-slate-50 p-1.5 rounded-xl border border-slate-100/50">
                
                {/* Tombol Hadir */}
                <button
                  onClick={() => handleSetStatus(std.id, "Hadir")}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                    currentStatus === "Hadir" 
                      ? "bg-emerald-500 text-white shadow-sm" 
                      : "text-slate-500 hover:bg-slate-200/50"
                  }`}
                >
                  <CheckCircle2 className={`w-4 h-4 mb-1 ${currentStatus === "Hadir" ? "text-emerald-100" : ""}`} />
                  <span className="text-[9px] font-bold tracking-wide uppercase">{t("coach_attendance_present")}</span>
                </button>

                {/* Tombol Sakit */}
                <button
                  onClick={() => handleSetStatus(std.id, "Sakit")}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                    currentStatus === "Sakit" 
                      ? "bg-amber-500 text-white shadow-sm" 
                      : "text-slate-500 hover:bg-slate-200/50"
                  }`}
                >
                  <AlertTriangle className={`w-4 h-4 mb-1 ${currentStatus === "Sakit" ? "text-amber-100" : ""}`} />
                  <span className="text-[9px] font-bold tracking-wide uppercase">{t("leave_type_sick")}</span>
                </button>

                {/* Tombol Izin */}
                <button
                  onClick={() => handleSetStatus(std.id, "Izin")}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                    currentStatus === "Izin" 
                      ? "bg-blue-500 text-white shadow-sm" 
                      : "text-slate-500 hover:bg-slate-200/50"
                  }`}
                >
                  <FileText className={`w-4 h-4 mb-1 ${currentStatus === "Izin" ? "text-blue-100" : ""}`} />
                  <span className="text-[9px] font-bold tracking-wide uppercase">{t("leave_type_permit")}</span>
                </button>

                {/* Tombol Alpa */}
                <button
                  onClick={() => handleSetStatus(std.id, "Alpa")}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                    currentStatus === "Alpa" 
                      ? "bg-rose-500 text-white shadow-sm" 
                      : "text-slate-500 hover:bg-slate-200/50"
                  }`}
                >
                  <XCircle className={`w-4 h-4 mb-1 ${currentStatus === "Alpa" ? "text-rose-100" : ""}`} />
                  <span className="text-[9px] font-bold tracking-wide uppercase">{t("leave_type_alpha")}</span>
                </button>

              </div>
            </div>
          );
        })}

        {filteredStudents.length === 0 && (
          <div className="py-10 text-center text-slate-400 text-sm font-medium">
            {t("coach_std_attendance_empty")}
          </div>
        )}
      </div>

      {/* SPACE UNTUK FLOATING BUTTON */}
      <div className="h-48" />

      {/* 5. FLOATING SAVE BUTTON */}
      <div className="fixed bottom-[104px] left-0 right-0 z-40 flex justify-center pointer-events-none px-5">
        <div className="w-full max-w-md pointer-events-auto">
          <button 
            onClick={handleSave}
            className="w-full bg-[#0D47A1] hover:bg-blue-800 text-white font-bold py-3.5 rounded-2xl shadow-[0_8px_25px_rgba(13,71,161,0.3)] transition-all flex items-center justify-center space-x-2 border border-blue-500/50 active:scale-[0.98]"
          >
            <Save className="w-5 h-5" />
            <span className="text-[14px]">{t("coach_std_attendance_save_btn")}</span>
          </button>
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
