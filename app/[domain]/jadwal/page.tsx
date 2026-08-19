"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  User,
  Info,
  ChevronRight,
  CheckCircle2,
  BookOpen,
  Sparkles,
  ShieldAlert,
} from "lucide-react";

interface TrainingSession {
  id: string;
  dateStr: string;
  dayName: string;
  fullDate: string;
  time: string;
  location: string;
  ku: string;
  coach: string;
  coachRole: string;
  topicTitle: string;
  description: string;
  steps: string[];
  isToday?: boolean;
}

export default function StudentSchedulePage() {
  const router = useRouter();

  // STATE MANAGEMENT
  const [currentView, setCurrentView] = useState<"main" | "detail_materi">("main");
  const [activeTab, setActiveTab] = useState<"jadwal" | "materi">("jadwal");
  const [selectedDate, setSelectedDate] = useState<string>("31");
  const [selectedSession, setSelectedSession] = useState<TrainingSession | null>(null);

  // DUMMY DATE STRIP
  const calendarDays = [
    { day: "Sel", date: "25", hasTraining: false },
    { day: "Rab", date: "26", hasTraining: true },
    { day: "Kam", date: "27", hasTraining: false },
    { day: "Jum", date: "28", hasTraining: true },
    { day: "Sab", date: "29", hasTraining: false },
    { day: "Min", date: "30", hasTraining: false },
    { day: "Sen", date: "31", hasTraining: true, isToday: true },
  ];

  // DATA SESI TERPADU (JADWAL & MATERI SINGKRON 100%)
  const sessions: TrainingSession[] = [
    {
      id: "ses-1",
      dateStr: "31",
      dayName: "Senin",
      fullDate: "31 Agustus 2026",
      time: "07:00 - 10:00 WIB",
      location: "Stadion Pakansari, Cibinong",
      ku: "KU-10 - KU-12 (Pagi)",
      coach: "Coach Shin Tae-yong",
      coachRole: "Pelatih Kepala (Head Coach)",
      topicTitle: "Teknik Menendang Bola (Kicking Mastery)",
      description: "Cara menendang bola dengan akurat menggunakan berbagai titik sentuh kaki untuk passing maupun shooting keras:",
      steps: [
        "Teknik menendang bola dengan kaki bagian dalam (Inside Foot Pass untuk akurasi pendek).",
        "Teknik menendang bola dengan punggung kaki (Instep / Laces Drive untuk tembakan keras).",
        "Teknik menendang bola dengan punggung kaki bagian dalam (Curling / Melengkungkan bola).",
        "Teknik menendang bola dengan punggung kaki bagian luar (Outside Trivela Pass).",
      ],
      isToday: true,
    },
    {
      id: "ses-2",
      dateStr: "28",
      dayName: "Jumat",
      fullDate: "28 Agustus 2026",
      time: "15:30 - 18:00 WIB",
      location: "Lapangan Jagorawi Sports Camp",
      ku: "KU-13 - KU-15 (Sore)",
      coach: "Coach Luis Milla",
      coachRole: "Pelatih Taktikal Squad Utama",
      topicTitle: "Transisi Bertahan & Gegenpressing",
      description: "Melatih kecepatan reaksi pemain sesaat setelah kehilangan bola di zona permainan lawan (Counter Pressing):",
      steps: [
        "Reaksi 5 detik pertama pasca kehilangan bola di area tengah.",
        "Menutup jalur pasokan bola (passing lane) pemain lawan terdekat.",
        "Koordinasi pressing bersama 3 pemain depan (Triangle Press).",
        "Transisi mundur seimbang jika lawan berhasil merotasi ke sayap.",
      ],
    },
    {
      id: "ses-3",
      dateStr: "26",
      dayName: "Rabu",
      fullDate: "26 Agustus 2026",
      time: "15:30 - 18:00 WIB",
      location: "Lapangan Karang Pawitan",
      ku: "KU-16 - KU-18 (Sore)",
      coach: "Coach Zinedine Zidane",
      coachRole: "Direktur Teknik & Pro-Development",
      topicTitle: "Visi Bermain & Finishing Chipped Ball",
      description: "Meningkatkan kecerdasan visi permainan di sepertiga akhir lapangan (Final Third) serta teknik eksekusi tenang:",
      steps: [
        "Scanning lapangan 360 derajat sebelum menerima umpan (Head-up scan).",
        "Sentuhan pertama progresif (Progressive First Touch ke arah gawang).",
        "Teknik mencungkil bola (Chipped / Lob Ball) saat kiper maju meninggalkan garis.",
        "Posisi penempatan badan saat menerima umpan silang mendatar.",
      ],
    },
  ];

  const handleOpenDetail = (item: TrainingSession) => {
    setSelectedSession(item);
    setCurrentView("detail_materi");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    if (currentView === "detail_materi") {
      setCurrentView("main");
      return;
    }
    router.push("/binna-banua/dashboard/siswa");
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* TOP STICKY HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={handleBack}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {currentView === "main" ? "Jadwal & Materi Latihan" : "Detail Modul Latihan"}
            </h1>
          </div>
        </div>

        {/* TAB SWITCHER & CALENDAR STRIP */}
        {currentView === "main" && (
          <div className="mt-4 space-y-4 animate-in fade-in duration-200">
            
            {/* MINI CALENDAR WEEK STRIP */}
            <div className="flex items-center justify-between bg-slate-50 border border-slate-100 p-2 rounded-2xl">
              {calendarDays.map((item) => {
                const isSelected = selectedDate === item.date;
                return (
                  <button
                    key={item.date}
                    onClick={() => {
                      setSelectedDate(item.date);
                      toast.info(`Menampilkan jadwal tanggal ${item.date} Agustus 2026`, { duration: 1000 });
                    }}
                    className={`flex flex-col items-center justify-center py-2 px-2 rounded-xl transition-all cursor-pointer relative ${
                      isSelected
                        ? "bg-slate-900 text-white shadow-sm scale-105"
                        : "text-slate-600 hover:bg-slate-200/50"
                    }`}
                  >
                    <span className={`text-[11px] font-semibold ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                      {item.day}
                    </span>
                    <span className="text-sm font-bold mt-0.5">{item.date}</span>
                    
                    {item.hasTraining && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-1 ${
                          isSelected ? "bg-emerald-400" : "bg-rose-500"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB SWITCHER */}
            <div className="bg-slate-100 p-1.5 rounded-2xl flex items-center justify-between">
              <button
                onClick={() => setActiveTab("jadwal")}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  activeTab === "jadwal"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                📅 Jadwal Latihan ({sessions.length})
              </button>
              <button
                onClick={() => setActiveTab("materi")}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  activeTab === "materi"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                ⚽ Materi & Pelatih ({sessions.length})
              </button>
            </div>

          </div>
        )}
      </div>

      {/* CONTENT WRAPPER */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        
        {/* ========================================================= */}
        {/* VIEW MAIN: TAB JADWAl ATAU TAB MATERI */}
        {/* ========================================================= */}
        {currentView === "main" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            
            {activeTab === "jadwal" ? (
              <>
                <div className="flex items-center justify-between text-xs font-medium text-slate-400 px-1">
                  <span>Agenda Sesi Lapangan</span>
                  <span>Agustus 2026</span>
                </div>

                {sessions.map((item) => {
                  const isMatchSelected = item.dateStr === selectedDate;
                  return (
                    <div
                      key={item.id}
                      className={`bg-white border p-5 rounded-2xl transition-all ${
                        isMatchSelected || item.isToday
                          ? "border-sky-500 shadow-sm bg-gradient-to-br from-white via-white to-sky-50/20"
                          : "border-slate-100 hover:border-slate-200 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2.5">
                        <div className="flex items-center space-x-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="text-sm font-semibold text-slate-800">
                            {item.dayName}, {item.fullDate}
                          </span>
                        </div>
                        {item.isToday && (
                          <span className="bg-emerald-50 text-emerald-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-emerald-200">
                            Hari Ini
                          </span>
                        )}
                      </div>

                      <div className="space-y-2 text-xs text-slate-600 font-medium">
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
                          <span>{item.time}</span>
                        </div>

                        <div className="flex items-center">
                          <MapPin className="w-4 h-4 text-rose-500 mr-2 flex-shrink-0" />
                          <span>{item.location}</span>
                        </div>
                        
                        <div className="flex items-center text-slate-700 font-semibold pt-1">
                          <User className="w-4 h-4 text-amber-500 mr-2 flex-shrink-0" />
                          <span>Pelatih Pembina: <strong className="text-slate-900">{item.coach}</strong></span>
                        </div>
                      </div>

                      <div className="pt-3 mt-3 border-t border-slate-50 flex items-center justify-between flex-wrap gap-2">
                        <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
                          👥 {item.ku}
                        </span>
                        
                        <button
                          onClick={() => handleOpenDetail(item)}
                          className="text-xs text-sky-600 font-semibold hover:text-sky-700 flex items-center space-x-1 cursor-pointer bg-sky-50 hover:bg-sky-100 px-3 py-1.5 rounded-xl transition-colors"
                        >
                          <Info className="w-3.5 h-3.5" />
                          <span>Lihat Materi</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            ) : (
              /* TAB MATERI & PELATIH (SINGKRON 100% DENGAN TANGGAL) */
              <>
                <div className="flex items-center justify-between text-xs font-medium text-slate-400 px-1">
                  <span>Silabus & Topik Latihan</span>
                  <span>Terjadwal Resmi</span>
                </div>

                {sessions.map((mat) => (
                  <div
                    key={mat.id}
                    onClick={() => handleOpenDetail(mat)}
                    className="bg-white border border-slate-100 hover:border-sky-200 p-5 rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all cursor-pointer group space-y-3"
                  >
                    {/* BADGE TANGGAL & LOKASI SINGKRON */}
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100/80">
                      <span className="flex items-center text-slate-700 font-semibold">
                        📅 {mat.dayName}, {mat.dateStr} Agus ({mat.time.split(" ")[0]})
                      </span>
                      <span className="truncate max-w-[140px] text-right">{mat.location}</span>
                    </div>

                    <div className="flex items-start justify-between pt-1">
                      <div className="flex items-start space-x-3.5 pr-2">
                        <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="bg-slate-100 text-slate-700 text-[11px] font-semibold px-2 py-0.5 rounded-md inline-block mb-1">
                            {mat.ku}
                          </span>
                          <h3 className="text-sm font-bold text-slate-800 leading-snug group-hover:text-sky-600 transition-colors">
                            {mat.topicTitle}
                          </h3>
                          
                          <div className="flex items-center space-x-1.5 mt-1 text-xs font-medium text-slate-600">
                            <User className="w-3.5 h-3.5 text-amber-500 inline" />
                            <span>{mat.coach}</span>
                            <span className="text-slate-400 font-normal">({mat.coachRole})</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 text-xs font-semibold text-sky-600 bg-sky-50 px-3 py-1.5 rounded-xl border border-sky-100 self-center flex-shrink-0">
                        <span>Detail</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                ))}

                {/* BANNER INFORMASI */}
                <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-sm relative overflow-hidden mt-2">
                  <div className="flex items-start space-x-3 relative z-10">
                    <Sparkles className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed">
                      <span className="font-semibold block text-sm text-white">Kurikulum Berstandar PSSI & FIFA</span>
                      <p className="text-slate-300 font-normal mt-1">
                        Seluruh sesi latihan disupervisi oleh jajaran pelatih berlisensi dengan metode modern yang ramah anak.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW DETAIL MATERI LATIHAN (CLEAN CHECKLIST) */}
        {/* ========================================================= */}
        {currentView === "detail_materi" && selectedSession && (
          <div className="space-y-5 animate-in slide-in-from-right-4 fade-in duration-200">
            
            {/* COACH HERO CARD */}
            <div className="bg-slate-900 text-white rounded-[24px] p-6 shadow-sm relative overflow-hidden space-y-4">
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />
              
              {/* BADGE TANGGAL & LOKASI DI DETAIL */}
              <div className="inline-flex items-center space-x-2 bg-white/10 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-200 border border-white/10">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>{selectedSession.dayName}, {selectedSession.fullDate} ({selectedSession.time})</span>
              </div>

              <div className="flex items-center space-x-4 border-b border-slate-800 pb-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-200 text-slate-900 flex items-center justify-center text-2xl font-bold shadow-xs flex-shrink-0">
                  ⚽
                </div>
                <div>
                  <span className="text-[11px] text-amber-400 font-semibold uppercase block">
                    {selectedSession.coachRole}
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-white leading-tight mt-0.5">
                    {selectedSession.coach}
                  </h2>
                  <span className="text-xs text-slate-300 font-medium">
                    Penanggung Jawab • {selectedSession.ku}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 font-medium uppercase block">Modul Latihan Hari Ini:</span>
                <h3 className="text-base font-bold text-sky-300 mt-0.5 leading-snug">
                  {selectedSession.topicTitle}
                </h3>
              </div>
            </div>

            {/* RINCIAN POIN-POIN MATERI LATIHAN */}
            <div className="bg-white border border-slate-100 rounded-[24px] p-6 shadow-sm space-y-4">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Panduan & Silabus Teknik
                </span>
                <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
                  {selectedSession.description}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                {selectedSession.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start space-x-3 bg-slate-50 border border-slate-100 p-3.5 rounded-2xl text-xs sm:text-sm text-slate-700 font-medium leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-4 mt-4 flex items-center space-x-2.5 text-xs text-slate-600 font-medium bg-sky-50/70 p-3.5 rounded-2xl border border-sky-100/60">
                <ShieldAlert className="w-4 h-4 text-sky-600 flex-shrink-0" />
                <span>Pastikan siswa tiba di {selectedSession.location.split(",")[0]} 15 menit sebelum latihan dimulai.</span>
              </div>
            </div>

            <div className="text-[11px] text-center text-slate-400 italic pt-1">
              Gunakan panah kiri di puncak layar untuk kembali.
            </div>

          </div>
        )}

      </div>

      {/* BILAH NAVIGASI RESMI */}
      <MobileDock />
    </div>
  );
}
