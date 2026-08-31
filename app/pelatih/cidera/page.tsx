"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import {
  ArrowLeft,
  CheckCircle2,
  Stethoscope,
  CalendarDays,
  User,
  Info
} from "lucide-react";

// Tipe Cedera Dummy Data yang masuk dari siswa
interface InjuryReport {
  id: string;
  studentName: string;
  studentClass: string;
  injuryType: string;
  injuryIcon: string;
  reportDate: string;
  notes: string;
  avatar: string;
}

const DUMMY_REPORTS: InjuryReport[] = [
  {
    id: "r1",
    studentName: "Andi Pratama",
    studentClass: "KU-15",
    injuryType: "Engkel / Kaki",
    injuryIcon: "🦶",
    reportDate: "12 Mei 2026",
    notes: "Terkena tekel saat latih tanding, sudah dibawa ke klinik.",
    avatar: "/agim.png"
  },
  {
    id: "r2",
    studentName: "Bima Arya",
    studentClass: "KU-17",
    injuryType: "Lutut / ACL",
    injuryIcon: "🦵",
    reportDate: "13 Mei 2026",
    notes: "Lutut terasa nyeri setelah berlari sprint.",
    avatar: "/bima.png"
  }
];

export default function CoachInjuryPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [reports, setReports] = useState<InjuryReport[]>(DUMMY_REPORTS);

  const handleConfirm = (id: string, name: string) => {
    // Simulasi API call atau proses persetujuan
    toast.success(t("coach_injury_success"), {
      description: `Status absensi ${name} diubah menjadi 'Sakit'.`,
      duration: 3000,
    });
    
    // Hapus laporan dari list
    setReports((prev) => prev.filter((report) => report.id !== id));
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-24">
      {/* HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">
              {t("coach_injury_title")}
            </h1>
          </div>
        </div>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full space-y-4">
        {reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-slate-800 font-bold mb-1">{t("coach_injury_empty")}</h3>
            <p className="text-xs text-slate-500">Semua anak dalam kondisi bugar hari ini!</p>
          </div>
        ) : (
          reports.map((report) => (
            <div key={report.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-[0_4px_12px_rgba(0,0,0,0.03)] overflow-hidden relative">
              {/* Badge Baru */}
              <div className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl shadow-sm flex items-center space-x-1">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse mr-1"></span>
                <span>BARU</span>
              </div>
              
              <div className="flex items-start space-x-3 mb-4 mt-2">
                <div className="w-12 h-12 rounded-full bg-slate-100 overflow-hidden border-2 border-white shadow-sm flex-shrink-0">
                  <img src={report.avatar} alt={report.studentName} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.src = "/agim.png"; }} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-800">{report.studentName}</h3>
                  <div className="flex items-center text-[11px] text-slate-500 font-medium mt-0.5 space-x-2">
                    <span className="flex items-center"><User className="w-3 h-3 mr-1" /> {report.studentClass}</span>
                    <span>•</span>
                    <span className="flex items-center"><CalendarDays className="w-3 h-3 mr-1" /> {report.reportDate}</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 mb-4">
                <div className="flex items-center space-x-2 mb-2">
                  <span className="text-lg">{report.injuryIcon}</span>
                  <span className="text-xs font-bold text-slate-700">{report.injuryType}</span>
                </div>
                <div className="flex items-start space-x-2 text-[11px] text-slate-600 leading-relaxed bg-white p-2 rounded-lg border border-slate-100">
                  <Info className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <p>{report.notes}</p>
                </div>
              </div>

              <button
                onClick={() => handleConfirm(report.id, report.studentName)}
                className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-600 font-bold py-3 rounded-xl border border-emerald-200 transition-colors flex items-center justify-center space-x-2 active:scale-95 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-xs">{t("coach_injury_confirm")}</span>
              </button>
            </div>
          ))
        )}
      </div>

      <MobileDock />
    </div>
  );
}
