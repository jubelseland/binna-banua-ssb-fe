"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Bell,
  BarChart3,
  FileText,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

interface NotificationItem {
  id: string;
  title: string;
  category: string;
  time: string;
  content: string;
  icon: "barchart" | "filetext" | "calendar";
  accentColor: "amber" | "sky" | "emerald";
  isUnread: boolean;
}

export default function CoachNotificationsPage() {
  const router = useRouter();
  const { t } = useTranslation();

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "notif-1",
      title: "Sistem Raport Semester 1 Dibuka",
      category: "coach_notif_cat_system",
      time: "coach_notif_time_just_now",
      content: "Harap segera menyelesaikan input nilai siswa KU-15 dan KU-17 sebelum 30 Agustus 2026.",
      icon: "barchart",
      accentColor: "sky",
      isUnread: true,
    },
    {
      id: "notif-2",
      title: "Andi Pratama Izin Sakit",
      category: "coach_notif_cat_permit",
      time: "coach_notif_time_1_hour",
      content: "Siswa melampirkan surat dokter. Mohon tinjau pengajuan izinnya di halaman Izin Pemain.",
      icon: "filetext",
      accentColor: "amber",
      isUnread: true,
    },
    {
      id: "notif-3",
      title: "Rapat Evaluasi Kurikulum",
      category: "coach_notif_cat_agenda",
      time: "coach_notif_time_yesterday",
      content: "Seluruh pelatih diwajibkan hadir pada hari Jumat, pukul 13:00 WIB di ruang rapat utama.",
      icon: "calendar",
      accentColor: "emerald",
      isUnread: false,
    }
  ]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isUnread: false })));
    toast.success(t("coach_notif_toast_read"));
  };

  const handleCardClick = (notif: NotificationItem) => {
    if (notif.isUnread) {
      setNotifications((prev) =>
        prev.map((item) => (item.id === notif.id ? { ...item, isUnread: false } : item))
      );
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* TOP STICKY HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <button
              onClick={() => router.push("/pelatih/dashboard")}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {t("coach_notif_title")}
              </h1>
            </div>
          </div>

          {notifications.some((n) => n.isUnread) && (
            <button
              onClick={handleMarkAllRead}
              className="text-[11px] font-semibold text-sky-600 bg-sky-50 hover:bg-sky-100/80 active:scale-95 px-3 py-1.5 rounded-xl border border-sky-100 transition-all cursor-pointer shadow-2xs"
            >
              {t("coach_notif_mark_read")}
            </button>
          )}
        </div>
      </div>

      {/* WRAPPER KONTEN */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-4">
        
        {/* BANNER INFORMASI RINGKAS */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center justify-between shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 border border-sky-100/70">
              <Bell className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 block">{t("coach_notif_banner_title")}</span>
              <span className="text-[11px] text-slate-500 font-normal block mt-0.5">
                {t("coach_notif_banner_desc")}
              </span>
            </div>
          </div>
          <div className="bg-slate-100 text-slate-700 font-semibold text-xs px-2.5 py-1 rounded-xl">
            {notifications.length} {t("coach_notif_info_label")}
          </div>
        </div>

        {/* DAFTAR KARTU NOTIFIKASI */}
        <div className="space-y-3.5 pt-1">
          {notifications.map((item) => {
            let badgeStyle = "bg-sky-50 text-sky-700 border-sky-100";
            let iconBoxStyle = "bg-sky-50 text-sky-600 border-sky-100";
            let IconComponent = BarChart3;

            if (item.accentColor === "amber") {
              badgeStyle = "bg-amber-50 text-amber-700 border-amber-200/80";
              iconBoxStyle = "bg-amber-50 text-amber-600 border-amber-200/60";
              IconComponent = FileText;
            } else if (item.accentColor === "emerald") {
              badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-100";
              iconBoxStyle = "bg-emerald-50 text-emerald-600 border-emerald-100";
              IconComponent = CalendarDays;
            }

            return (
              <div
                key={item.id}
                onClick={() => handleCardClick(item)}
                className={`bg-white rounded-[22px] p-5 transition-all duration-200 cursor-pointer group border relative overflow-hidden ${
                  item.isUnread
                    ? "border-sky-300/80 shadow-sm bg-gradient-to-br from-white via-white to-sky-50/15"
                    : "border-slate-200/70 hover:border-slate-300 shadow-[0_2px_10px_rgba(0,0,0,0.02)]"
                }`}
              >
                {/* PENANDA TITIK BELUM DIBACA */}
                {item.isUnread && (
                  <span className={`absolute top-4 right-4 w-2.5 h-2.5 rounded-full ring-4 animate-pulse ${
                    item.accentColor === "amber" ? "bg-amber-500 ring-amber-500/10" : 
                    item.accentColor === "emerald" ? "bg-emerald-500 ring-emerald-500/10" : 
                    "bg-sky-500 ring-sky-500/10"
                  }`} />
                )}

                {/* HEADER KARTU: KATEGORI & WAKTU */}
                <div className="flex items-center justify-between text-xs pr-4 mb-3">
                  <span className={`px-2.5 py-0.5 rounded-lg font-semibold text-[11px] border ${badgeStyle}`}>
                    {t(item.category as any)}
                  </span>
                  <span className="text-[11px] text-slate-400 font-normal">{t(item.time as any)}</span>
                </div>

                {/* BODY KARTU: IKON & ISI TEKS */}
                <div className="flex items-start space-x-3.5 pt-0.5">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 border transition-transform group-hover:scale-105 ${iconBoxStyle}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>

                  <div className="flex flex-col min-w-0 pr-1">
                    <h3 className="text-sm sm:text-base font-bold text-slate-800 transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 font-normal mt-1 leading-relaxed line-clamp-3">
                      {item.content}
                    </p>
                  </div>
                </div>

              </div>
            );
          })}
        </div>

        {/* CATATAN KEAMANAN INFORMASI */}
        <div className="pt-2 flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>{t("coach_notif_footer")}</span>
        </div>

      </div>

      <MobileDock />
    </div>
  );
}
