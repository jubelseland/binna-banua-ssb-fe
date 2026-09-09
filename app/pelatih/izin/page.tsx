"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  CalendarDays,
  User,
  Filter
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

type IzinStatus = "pending" | "disetujui" | "ditolak";

interface IzinRequest {
  id: string;
  name: string;
  ku: string;
  type: string;
  duration: string;
  reason: string;
  date: string;
  status: IzinStatus;
}

export default function CoachIzinPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<"semua" | IzinStatus>("semua");

  // DUMMY DATA INITIAL STATE
  const initialIzinRequests: IzinRequest[] = [
    {
      id: "iz-1",
      name: "Andi Pratama",
      ku: "KU-15",
      type: "Sakit",
      duration: "2 Hari",
      reason: "Sakit demam tinggi, anjuran istirahat dari dokter klinik.",
      date: "28 Apr - 29 Apr 2026",
      status: "pending",
    },
    {
      id: "iz-2",
      name: "Bima Arya",
      ku: "KU-17",
      type: "Izin",
      duration: "1 Hari",
      reason: "Acara keluarga (pernikahan kakak kandung) di luar kota.",
      date: "30 Apr 2026",
      status: "pending",
    },
    {
      id: "iz-3",
      name: "Kevin Sanjaya",
      ku: "KU-15",
      type: "Sakit",
      duration: "3 Hari",
      reason: "Cedera engkel saat bermain di sekolah, perlu pemulihan.",
      date: "25 Apr - 27 Apr 2026",
      status: "disetujui",
    },
    {
      id: "iz-4",
      name: "Rizky Ridho",
      ku: "KU-12",
      type: "Izin",
      duration: "4 Hari",
      reason: "Pulang kampung mengunjungi kakek nenek.",
      date: "20 Apr - 23 Apr 2026",
      status: "ditolak",
    },
  ];

  const [requests, setRequests] = useState<IzinRequest[]>(initialIzinRequests);

  const handleApprove = (id: string, name: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "disetujui" as IzinStatus } : r))
    );
    toast.success(`Pengajuan izin ${name} berhasil disetujui.`);
  };

  const handleReject = (id: string, name: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "ditolak" as IzinStatus } : r))
    );
    toast.error(`Pengajuan izin ${name} ditolak.`);
  };

  const filteredRequests = activeTab === "semua" 
    ? requests 
    : requests.filter(req => req.status === activeTab);

  const pendingCount = requests.filter(r => r.status === "pending").length;
  const approvedCount = requests.filter(r => r.status === "disetujui").length;
  const rejectedCount = requests.filter(r => r.status === "ditolak").length;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* HEADER TACTICAL DARK */}
      <div className="relative bg-[#0D47A1] px-5 pt-8 pb-16 overflow-hidden shadow-md">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center space-x-3.5 relative z-10">
          <button
            onClick={() => router.push("/pelatih/dashboard")}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all shadow-sm cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">{t("coach_leave_management")}</h1>
            <p className="text-[11px] text-blue-200 font-medium">{t("coach_leave_desc")}</p>
          </div>
        </div>
      </div>

      {/* SUMMARY STATS (OVERLAPPING HEADER) */}
      <div className="px-5 -mt-10 relative z-20 mb-6">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="flex flex-col items-center flex-1 border-r border-slate-100">
            <span className="text-2xl font-black text-amber-500">{pendingCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{t("coach_leave_queue")}</span>
          </div>
          <div className="flex flex-col items-center flex-1 border-r border-slate-100">
            <span className="text-2xl font-black text-emerald-500">{approvedCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{t("coach_leave_approved")}</span>
          </div>
          <div className="flex flex-col items-center flex-1">
            <span className="text-2xl font-black text-rose-500">{rejectedCount}</span>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">{t("coach_leave_rejected")}</span>
          </div>
        </div>
      </div>

      {/* TABS & FILTER */}
      <div className="px-5 mb-4">
        <div className="bg-slate-200/60 p-1.5 rounded-2xl flex items-center justify-between">
          {(["semua", "pending", "disetujui", "ditolak"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-xl text-[11px] font-bold transition-all duration-200 cursor-pointer capitalize ${
                activeTab === tab
                  ? "bg-white text-blue-700 shadow-sm border border-slate-100"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t(`leave_tab_${tab === 'semua' ? 'all' : tab === 'disetujui' ? 'approved' : tab === 'ditolak' ? 'rejected' : tab}`)}
            </button>
          ))}
        </div>
      </div>

      {/* LIST OF REQUESTS */}
      <div className="px-5 space-y-4">
        {filteredRequests.map((req) => {
          const isPending = req.status === "pending";
          const isApproved = req.status === "disetujui";
          const isRejected = req.status === "ditolak";

          // Dynamic styles based on status (Clean & Professional)
          let borderColor = "border-slate-200";
          let badgeBg = "bg-slate-100";
          let badgeText = "text-slate-600";
          let Icon = AlertTriangle;

          if (isPending) {
            borderColor = "border-amber-200";
            badgeBg = "bg-amber-100";
            badgeText = "text-amber-700";
            Icon = AlertTriangle;
          } else if (isApproved) {
            borderColor = "border-emerald-200";
            badgeBg = "bg-emerald-100";
            badgeText = "text-emerald-700";
            Icon = CheckCircle2;
          } else if (isRejected) {
            borderColor = "border-rose-200";
            badgeBg = "bg-rose-100";
            badgeText = "text-rose-700";
            Icon = XCircle;
          }

          return (
            <div key={req.id} className={`bg-white rounded-[24px] p-4 border ${borderColor} shadow-sm relative overflow-hidden transition-all hover:shadow-md group`}>
              {/* Subtle status indicator edge */}
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                isPending ? "bg-amber-400" : isApproved ? "bg-emerald-400" : "bg-rose-400"
              }`} />

              <div className="flex justify-between items-start mb-3 pl-2">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-[14px] flex items-center justify-center ${
                    isPending ? "bg-amber-50 text-amber-500" : isApproved ? "bg-emerald-50 text-emerald-500" : "bg-rose-50 text-rose-500"
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-bold text-slate-800 flex items-center">
                      {req.name} 
                      <span className="ml-2 bg-slate-100 text-slate-500 text-[9px] font-bold px-2 py-0.5 rounded-full border border-slate-200">
                        {req.ku}
                      </span>
                    </h3>
                    <div className="flex items-center space-x-2 mt-0.5 text-[11px] font-medium text-slate-500">
                      <span className={`px-2 py-0.5 rounded-md ${req.type === 'Sakit' ? 'bg-orange-50 text-orange-600 border border-orange-100' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                        {req.type === 'Sakit' ? t("leave_type_sick") : t("leave_type_permit")}
                      </span>
                      <span>•</span>
                      <span>{req.duration.split(" ")[0]} {t("leave_days")}</span>
                    </div>
                  </div>
                </div>
                <span className={`${badgeBg} ${badgeText} text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border border-white/50 shadow-sm`}>
                  {t(`leave_status_${req.status === 'disetujui' ? 'approved' : req.status === 'ditolak' ? 'rejected' : 'pending'}`)}
                </span>
              </div>

              <div className="pl-2 pr-1 mb-4">
                <p className="text-[12px] text-slate-600 leading-relaxed font-medium bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  &quot;{req.reason}&quot;
                </p>
                <div className="flex items-center text-[10px] font-semibold text-slate-400 mt-2.5 ml-1">
                  <CalendarDays className="w-3.5 h-3.5 mr-1.5 text-slate-300" /> {req.date}
                </div>
              </div>

              {isPending && (
                <div className="pl-2 flex items-center space-x-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => toast.info(`Dokumen lampiran izin ${req.name} sedang dibuka.`)}
                    className="flex-1 bg-white hover:bg-slate-50 border-2 border-slate-200 text-slate-600 text-[12px] font-bold py-2.5 rounded-xl transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-slate-400" />
                    <span>{t("coach_leave_view_doc")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(req.id, req.name)}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-bold py-2.5 rounded-xl transition-colors shadow-sm shadow-blue-600/20 cursor-pointer active:scale-95"
                  >
                    {t("coach_leave_approve")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(req.id, req.name)}
                    className="w-11 h-11 bg-rose-50 hover:bg-rose-100 border border-rose-100 rounded-xl flex items-center justify-center text-rose-600 transition-colors shrink-0 cursor-pointer active:scale-95"
                    title={t("coach_leave_reject")}
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {filteredRequests.length === 0 && (
          <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
            <Filter className="w-10 h-10 text-slate-300 mb-3" />
            <h4 className="text-[13px] font-bold text-slate-600">{t("coach_leave_empty_title")}</h4>
            <p className="text-[11px] text-slate-400 mt-1">{t("coach_leave_empty_desc")} &quot;{t(`leave_tab_${activeTab === 'semua' ? 'all' : activeTab === 'disetujui' ? 'approved' : activeTab === 'ditolak' ? 'rejected' : activeTab}`)}&quot;</p>
          </div>
        )}
      </div>

      <MobileDock />
    </div>
  );
}
