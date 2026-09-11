/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Share2,
  Calendar,
  User,
  ChevronRight,
  Trophy,
  CreditCard,
  BarChart3,
  Megaphone,
} from "lucide-react";
import { AnnouncementShareSheet } from "@/components/features/announcements/announcement-share-sheet";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import { useSectionBack } from "@/lib/nav/use-section-back";

// Simulasi data fetch berdasarkan ID
const getNotificationDetail = (id: string) => {
  const dummyData: Record<string, any> = {
    "turnamen-musim-panas": {
      title: "Pendaftaran Turnamen Musim Panas 2026 Dibuka!",
      category: "📢 Info SSB",
      date: "28 Agustus 2026",
      author: "Manajemen SSB Binna Banua",
      content:
        "Segera daftarkan diri pada seleksi internal akademi dan jadilah juara mewakili Binna Banua.\n\nTurnamen bergengsi ini akan dilaksanakan di pertengahan musim panas dan diikuti oleh berbagai akademi terbaik se-Indonesia. Pemain yang lolos seleksi internal akan mendapatkan pemusatan latihan khusus.",
      accentColor: "sky",
      icon: "megaphone",
    },
    "briefing-pelatih": {
      title: "Briefing Pelatih Mingguan",
      category: "📢 Info SSB",
      date: "29 April 2026",
      author: "Kepala Akademi",
      content:
        "Dimohon seluruh pelatih kepala untuk hadir di ruang rapat utama hari Jumat pukul 13:00 untuk evaluasi program.\n\nFokus pembahasan kita kali ini adalah performa tim di turnamen sebelumnya dan persiapan menyambut jadwal padat di bulan depan.",
      accentColor: "sky",
      icon: "megaphone",
    },
  };

  return (
    dummyData[id] || {
      title: "Pengumuman Resmi Sekolah Sepak Bola",
      category: "📢 Info Sekolah",
      date: "29 Apr 2026",
      author: "Admin SSB Binna Banua",
      content:
        "Ini adalah pengumuman demo. Silakan cek jadwal dan tagihan secara berkala untuk memastikan tidak ada informasi penting yang terlewatkan. Terima kasih atas perhatiannya.",
      accentColor: "sky",
      icon: "megaphone",
    }
  );
};

export default function AnnouncementDetailPage() {
  const { goBack } = useSectionBack();
  const { t } = useTranslation();
  const params = useParams();
  const id = params?.id as string;

  const [data, setData] = useState<any>(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    // Simulasi loading fetch data
    if (id) {
      setData(getNotificationDetail(id));
    }
  }, [id]);

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-slate-500 font-medium">
            {t("announcement_loading")}
          </p>
        </div>
      </div>
    );
  }

  // Setelan gaya berdasarkan kategori
  let badgeStyle = "bg-sky-500 shadow-sky-500/30";
  let gradientOverlay = "from-blue-900/90 to-sky-900/40";
  let IconComponent = Megaphone;

  if (data.accentColor === "amber") {
    badgeStyle = "bg-amber-500 shadow-amber-500/30";
    gradientOverlay = "from-amber-900/90 to-amber-900/40";
    IconComponent = Trophy;
  } else if (data.accentColor === "rose") {
    badgeStyle = "bg-rose-500 shadow-rose-500/30";
    gradientOverlay = "from-rose-900/90 to-rose-900/40";
    IconComponent = CreditCard;
  } else if (data.accentColor === "emerald") {
    badgeStyle = "bg-emerald-500 shadow-emerald-500/30";
    gradientOverlay = "from-emerald-900/90 to-emerald-900/40";
    IconComponent = BarChart3;
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      {/* TOP HEADER - CLEAN & ELEGANT */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center justify-between">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-slate-50 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all cursor-pointer border border-slate-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[15px] font-bold text-slate-800">
          {t("announcement_detail")}
        </h1>
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          aria-label={t("announcement_share")}
          className="w-10 h-10 rounded-full bg-slate-50 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all cursor-pointer border border-slate-100"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {/* CONTENT WRAPPER */}
      <div className="px-5 pt-6 max-w-lg mx-auto w-full space-y-5">
        {/* JUDUL & KATEGORI */}
        <div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold text-white shadow-sm uppercase tracking-wider mb-3 ${badgeStyle}`}
          >
            <IconComponent className="w-3 h-3 mr-1.5" />
            {data.category}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight drop-shadow-sm">
            {data.title}
          </h1>
        </div>

        {/* META INFO CARD */}
        <div className="bg-white rounded-2xl p-4 shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-slate-100 flex items-center justify-start">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-400">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {t("announcement_published")}
              </p>
              <p className="text-xs font-bold text-slate-700 mt-0.5">
                {data.date}
              </p>
            </div>
          </div>
        </div>

        {/* MAIN ARTICLE */}
        <div className="bg-white rounded-3xl p-6 shadow-[0_2px_15px_rgba(0,0,0,0.03)] border border-slate-100">
          <div className="prose prose-sm prose-slate max-w-none">
            {data.content.split("\n").map((paragraph: string, idx: number) => (
              <p
                key={idx}
                className="text-slate-600 leading-relaxed mb-4 text-[13px] sm:text-sm"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>

      <MobileDock />

      <AnnouncementShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={data.title}
      />
    </div>
  );
}
