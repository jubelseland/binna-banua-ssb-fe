"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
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
import { useTranslation } from "@/store/i18n-store";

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
  const { t } = useTranslation();
  
  const { data: apiSchedules, isLoading: isSchedulesLoading } = useCoachSchedules({ sort: "-session_date" });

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

  // DATA SESI TERPADU (JADWAL & MATERI SINGKRON) DARI API + FALLBACK DUMMY
  const todayIso = new Date().toISOString().split('T')[0];
  const sessions: TrainingSession[] = apiSchedules ? apiSchedules.map((sch) => {
    const schDate = new Date(sch.session_date);
    const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const monthNames = ["Agustus", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    
    return {
      id: sch.id,
      dateStr: schDate.getDate().toString(),
      dayName: dayNames[schDate.getDay()],
      fullDate: `${schDate.getDate()} ${monthNames[schDate.getMonth()]} ${schDate.getFullYear()}`,
      time: `${sch.start_time.substring(0, 5)} - ${sch.end_time.substring(0, 5)}`,
      location: sch.location || "Lapangan Utama",
      ku: sch.batch?.name || "UMUM",
      coach: sch.coach?.name || "Coach Dummy",
      coachRole: "Pelatih Kepala (Dummy)", 
      topicTitle: sch.notes || "Materi Latihan Reguler",
      description: "Cara menendang bola dengan akurat menggunakan berbagai titik sentuh kaki untuk passing maupun shooting keras: (Data Dummy karena API belum punya kolom ini)",
      steps: [
        "Teknik menendang bola dengan kaki bagian dalam.",
        "Teknik menendang bola dengan punggung kaki.",
        "Teknik menendang bola dengan punggung kaki bagian dalam.",
        "Teknik menendang bola dengan punggung kaki bagian luar.",
      ],
      isToday: sch.session_date === todayIso,
    };
  }) : [];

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
                {currentView === "main" ? t("coach_schedule_title_main") : t("coach_schedule_title_detail")}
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
                      toast.info(`${t("coach_schedule_toast_date")} ${item.date} Agustus 2026`, { duration: 1000 });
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
                {t("coach_schedule_tab_schedule")}
              </button>
              <button
                onClick={() => setActiveTab("materi")}
                className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
                  activeTab === "materi"
                    ? "bg-white text-blue-700 shadow-sm border border-slate-100"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {t("coach_schedule_tab_module")}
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
                  <span>{t("coach_schedule_timeline_title")}</span>
                  <span>{t("coach_schedule_timeline_month")}</span>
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
                            {t("coach_schedule_btn_module")}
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
                  <span>{t("coach_schedule_syllabus_title")}</span>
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
                            <span>{t("coach_schedule_estimated_players")}</span>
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
                      <span className="font-bold block text-sm text-white">{t("coach_schedule_banner_title")}</span>
                      <p className="text-slate-300 font-medium mt-1">
                        {t("coach_schedule_banner_desc")}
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
                <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider block mb-1">{t("coach_schedule_detail_label")}</span>
                <h3 className="text-xl font-black text-white leading-tight">
                  {selectedSession.topicTitle}
                </h3>
              </div>
            </div>

            {/* RINCIAN POIN-POIN MATERI LATIHAN */}
            <div className="bg-white border border-slate-200 rounded-[24px] p-6 shadow-sm space-y-4">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  {t("coach_schedule_detail_objective")}
                </span>
                <p className="text-sm font-medium text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  {selectedSession.description}
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  {t("coach_schedule_detail_steps")}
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
                  <span>{t("coach_schedule_detail_modify_btn")}</span>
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
