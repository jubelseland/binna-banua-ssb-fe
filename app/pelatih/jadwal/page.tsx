"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Info,
  ChevronRight,
  CheckCircle2,
  BookOpen,
  Sparkles,
  ShieldAlert,
  Edit3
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

export default function TeacherSchedulePage() {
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

  // DATA SESI TERPADU (JADWAL & MATERI SINGKRON)
  const sessions: TrainingSession[] = [
    {
      id: "ses-1",
      dateStr: "31",
      dayName: "Senin",
      fullDate: "31 Agustus 2026",
      time: "07:00 - 10:00",
      location: "Stadion Pakansari, Cibinong",
      ku: "KU-10 - KU-12",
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
      time: "15:30 - 18:00",
      location: "Lapangan Jagorawi Sports Camp",
      ku: "KU-13 - KU-15",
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
      time: "15:30 - 18:00",
      location: "Lapangan Karang Pawitan",
      ku: "KU-16 - KU-18",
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
    router.push("/pelatih/dashboard");
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      
      {/* TOP STICKY HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-sm border-b border-slate-100 transition-all">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <button
              onClick={handleBack}
              className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {currentView === "main" ? "Jadwal & Modul" : "Detail Modul"}
              </h1>
            </div>
          </div>
          {currentView === "detail_materi" && (
            <button className="text-blue-600 bg-blue-50 hover:bg-blue-100 p-2 rounded-full transition-colors">
              <Edit3 className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* TAB SWITCHER & CALENDAR STRIP */}
        {currentView === "main" && (
          <div className="mt-4 space-y-4 animate-in fade-in duration-200">
            
            {/* MINI CALENDAR WEEK STRIP */}
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 p-2 rounded-2xl shadow-inner">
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
                        ? "bg-blue-600 text-white shadow-md scale-105"
                        : "text-slate-600 hover:bg-slate-200/50"
                    }`}
                  >
                    <span className={`text-[11px] font-bold ${isSelected ? "text-blue-100" : "text-slate-500"}`}>
                      {item.day}
                    </span>
                    <span className="text-sm font-black mt-0.5">{item.date}</span>
                    
                    {item.hasTraining && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-1 ${
                          isSelected ? "bg-white" : "bg-blue-500"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB SWITCHER */}
            <div className="bg-slate-200/50 p-1.5 rounded-2xl flex items-center justify-between">
              <button
                onClick={() => setActiveTab("jadwal")}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                  activeTab === "jadwal"
                    ? "bg-white text-blue-700 shadow-sm border border-slate-100"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Jadwal Melatih
              </button>
              <button
                onClick={() => setActiveTab("materi")}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                  activeTab === "materi"
                    ? "bg-white text-blue-700 shadow-sm border border-slate-100"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Materi & Silabus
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
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1 uppercase tracking-wider mb-2">
                  <span>Timeline Melatih Anda</span>
                  <span>Agustus 2026</span>
                </div>

                <div className="relative pl-5 space-y-4">
                  {/* Garis vertikal timeline utama */}
                  <div className="absolute left-[7px] top-2 bottom-4 w-0.5 bg-slate-200" />

                  {sessions.map((item, idx) => {
                    const isMatchSelected = item.dateStr === selectedDate;
                    const isBlue = idx % 2 === 0;
                    const colorClass = isBlue ? "blue" : "orange";
                    const bgClass = isBlue ? "bg-blue-50" : "bg-orange-50";
                    const textClass = isBlue ? "text-blue-700" : "text-orange-700";
                    const borderClass = isBlue ? "border-blue-100" : "border-orange-100";
                    const dotClass = isBlue ? "bg-blue-500" : "bg-orange-500";
                    const cardBorder = isMatchSelected || item.isToday 
                      ? (isBlue ? "border-blue-300 shadow-md" : "border-orange-300 shadow-md") 
                      : "border-slate-200 shadow-sm";
                    
                    return (
                      <div
                        key={item.id}
                        className={`relative bg-white rounded-2xl p-4 border transition-all ${cardBorder}`}
                      >
                        {/* Timeline dot */}
                        <div className={`absolute top-4 -left-[19px] w-4 h-4 ${bgClass} rounded-full border-[3px] border-white flex items-center justify-center shadow-sm`}>
                          <div className={`w-1.5 h-1.5 ${dotClass} rounded-full`} />
                        </div>
                        
                        <div className="flex justify-between items-start">
                          <div>
                            <span className={`inline-flex items-center justify-center ${bgClass} ${textClass} text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider mb-2 border ${borderClass}`}>
                              {item.ku}
                            </span>
                            <h3 className="text-sm font-bold text-slate-800 leading-tight pr-2">
                              {item.topicTitle}
                            </h3>
                          </div>
                          <div className="bg-slate-50 border border-slate-100 px-2.5 py-1.5 rounded-xl text-center min-w-[55px] shadow-inner shrink-0">
                            <span className="block text-xs font-extrabold text-slate-700">{item.time.split(" - ")[0]}</span>
                            <span className="block text-[9px] font-bold text-slate-400">{item.time.split(" - ")[1]}</span>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                          <div className="flex flex-col space-y-1.5 text-[11px] font-medium text-slate-500">
                            <div className="flex items-center">
                              <MapPin className="w-3.5 h-3.5 mr-1.5 text-slate-400" /> {item.location}
                            </div>
                            <div className="flex items-center">
                              <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" /> {item.dayName}, {item.fullDate}
                            </div>
                          </div>
                          
                          <button
                            onClick={() => handleOpenDetail(item)}
                            className="text-[10px] text-blue-600 font-bold bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-xl transition-colors shadow-sm cursor-pointer"
                          >
                            Modul
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* TAB MATERI & SILABUS */
              <>
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1 uppercase tracking-wider">
                  <span>Silabus & Topik Latihan</span>
                </div>

                {sessions.map((mat) => (
                  <div
                    key={mat.id}
                    onClick={() => handleOpenDetail(mat)}
                    className="bg-white border border-slate-200 hover:border-blue-300 p-5 rounded-2xl shadow-sm transition-all cursor-pointer group space-y-3 relative overflow-hidden"
                  >
                    {/* Badge Samping */}
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500" />

                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100/80">
                      <span className="flex items-center text-slate-700 font-bold">
                        📅 {mat.dayName}, {mat.dateStr} Agus
                      </span>
                      <span className="text-slate-400 font-bold">{mat.ku}</span>
                    </div>

                    <div className="flex items-start justify-between pt-1">
                      <div className="flex items-start space-x-3.5 pr-2">
                        <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white border border-slate-800 flex items-center justify-center flex-shrink-0 shadow-md group-hover:scale-105 transition-transform">
                          <BookOpen className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-800 leading-snug group-hover:text-blue-600 transition-colors">
                            {mat.topicTitle}
                          </h3>
                          
                          <div className="flex items-center space-x-1.5 mt-1.5 text-[11px] font-bold text-slate-500">
                            <Users className="w-3.5 h-3.5 text-blue-500 inline" />
                            <span>Perkiraan: 24 Pemain</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100 self-center flex-shrink-0">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                ))}

                {/* BANNER INFORMASI */}
                <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-md relative overflow-hidden mt-4">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
                  <div className="flex items-start space-x-3 relative z-10">
                    <Sparkles className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed">
                      <span className="font-bold block text-sm text-white">Panduan Silabus Musim Ini</span>
                      <p className="text-slate-300 font-medium mt-1">
                        Kurikulum bulan Agustus berfokus pada transisi permainan dan penguasaan penguasaan bola (Possession).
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
            <div className="bg-slate-900 text-white rounded-[24px] p-6 shadow-md relative overflow-hidden space-y-4">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
              
              <div className="inline-flex items-center space-x-2 bg-white/10 px-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-200 border border-white/10 shadow-inner">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                <span>{selectedSession.dayName}, {selectedSession.fullDate} ({selectedSession.time})</span>
              </div>

              <div>
                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider block mb-1">Modul Latihan Anda:</span>
                <h3 className="text-xl font-black text-white leading-tight">
                  {selectedSession.topicTitle}
                </h3>
              </div>
            </div>

            {/* RINCIAN POIN-POIN MATERI LATIHAN */}
            <div className="bg-white border border-slate-200 rounded-[24px] p-6 shadow-sm space-y-4">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Sasaran Latihan (Objektif)
                </span>
                <p className="text-sm font-medium text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  {selectedSession.description}
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Tahapan / Menu Drill
                </span>
                {selectedSession.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex items-start space-x-3 bg-white border border-slate-200 p-3.5 rounded-2xl text-xs sm:text-sm text-slate-700 font-medium leading-relaxed shadow-sm hover:border-blue-300 transition-colors"
                  >
                    <div className="w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0 border border-emerald-100 mt-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-5 mt-5">
                <button className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-colors shadow-md flex items-center justify-center space-x-2">
                  <Edit3 className="w-4 h-4" />
                  <span>Modifikasi Silabus Sesi Ini</span>
                </button>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* BILAH NAVIGASI RESMI */}
      <MobileDock />
    </div>
  );
}
