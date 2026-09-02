"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  FileText,
  Download,
  FileDown
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";

export default function StudentReportCardPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);

  // DUMMY DATA UNTUK DAFTAR RAPORT
  const [reports, setReports] = useState([
    {
      id: "rp-1",
      title: "Raport KU-17 Imanda",
      date: "Desember 2026",
      url: "#", 
    },
    {
      id: "rp-2",
      title: "Raport KU-15 Imanda",
      date: "Juni 2025",
      url: "#",
    }
  ]);

  const handleDownload = (id: string) => {
    toast.success(t("student_raport_download_success"));
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-32 select-none font-sans">
      {/* HEADER TOP BAR */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.push("/siswa/dashboard")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {t("student_raport_title")}
            </h1>
          </div>
        </div>
      </div>

      {/* CONTENT WRAPPER */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        {/* HERO PLAYER IDENTITY CARD (Sederhana tanpa nilai rata-rata) */}
        <div className="relative bg-gradient-to-br from-sky-500 via-sky-400 to-blue-600 rounded-[24px] p-5 text-white shadow-sm overflow-hidden">
          <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-white/15 rounded-full blur-xl pointer-events-none" />

          <div className="relative z-10 flex items-center space-x-3.5">
            <div className="w-16 h-16 rounded-full bg-white p-0.5 shadow-md flex-shrink-0 overflow-hidden">
              <img src={user?.avatar_url || "/agim.png"} alt="Foto Siswa" className="w-full h-full object-cover rounded-full" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-snug drop-shadow-xs">
                {user?.name || "Imanda"}
              </h2>
              <span className="text-xs text-sky-100 font-medium block mt-0.5">
                {t("student_raport_player")} (Forward) • KU-17
              </span>
            </div>
          </div>
        </div>

        {/* LIST OF REPORTS */}
        <div>
          <h2 className="text-sm font-bold text-slate-800 mb-3 px-1">{t("student_raport_available")}</h2>
          
          <div className="space-y-3">
            {reports.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-xs flex flex-col items-center justify-center">
                <FileText className="w-10 h-10 text-slate-300 mb-3" />
                <p className="text-sm font-semibold text-slate-700">{t("student_raport_empty_title")}</p>
                <p className="text-xs text-slate-400 mt-1">{t("student_raport_empty_desc")}</p>
              </div>
            ) : (
              reports.map((report) => (
                <div key={report.id} className="bg-white rounded-[20px] p-4 border border-slate-100 shadow-sm flex items-center justify-between group hover:border-sky-200 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center group-hover:bg-sky-100 transition-colors">
                      <FileDown className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">{report.title}</h3>
                      <p className="text-xs text-slate-500 font-medium">{report.date}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDownload(report.id)}
                    className="bg-sky-50 text-sky-600 hover:bg-sky-100 font-bold px-3 py-2 rounded-xl text-[11px] flex items-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t("student_raport_download")}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      <MobileDock />
    </div>
  );
}
