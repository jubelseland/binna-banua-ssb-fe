"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Activity,
  HeartPulse,
  Info,
  ChevronRight,
  Stethoscope,
  Send
} from "lucide-react";
import { HospitalCard, HospitalRecord } from "@/components/cards/CideraCard";

// Tipe Cedera
const INJURY_TYPES = [
  { id: "lutut", label: "Lutut / ACL", icon: "🦵", color: "bg-blue-50 text-blue-600 border-blue-200" },
  { id: "engkel", label: "Engkel / Kaki", icon: "🦶", color: "bg-emerald-50 text-emerald-600 border-emerald-200" },
  { id: "paha", label: "Paha / Hamstring", icon: "🦵", color: "bg-amber-50 text-amber-600 border-amber-200" },
  { id: "kepala", label: "Kepala / Benturan", icon: "🤕", color: "bg-red-50 text-red-600 border-red-200" },
  { id: "bahu", label: "Bahu / Tangan", icon: "💪", color: "bg-purple-50 text-purple-600 border-purple-200" },
  { id: "lainnya", label: "Lainnya", icon: "🩺", color: "bg-slate-50 text-slate-600 border-slate-200" },
];

// Data Rumah Sakit Dummy
const HOSPITALS: Record<string, HospitalRecord[]> = {
  lutut: [
    { id: "h1", name: "Klinik Fisioterapi Mitra", type: "Fisioterapi", distance: "2.5 km", address: "Jl. Pemuda No. 45, Depok", phone: "021-555-0101", specialty: "Spesialis ACL & Meniscus" },
    { id: "h2", name: "RS Olahraga Nasional", type: "RS Olahraga", distance: "8.1 km", address: "Cibubur, Jakarta Timur", phone: "021-555-0202", specialty: "Bedah Ortopedi & Olahraga" },
  ],
  engkel: [
    { id: "h1", name: "Klinik Fisioterapi Mitra", type: "Fisioterapi", distance: "2.5 km", address: "Jl. Pemuda No. 45, Depok", phone: "021-555-0101", specialty: "Rehabilitasi Engkel & Keseleo" },
    { id: "h3", name: "Klinik Tulang & Sendi Sehat", type: "Klinik Umum", distance: "4.2 km", address: "Margonda Raya No. 12", phone: "021-555-0303", specialty: "Penanganan Keseleo Akut" },
  ],
};
// Default fallback if no specific hospitals
const DEFAULT_HOSPITALS: HospitalRecord[] = [
  { id: "h2", name: "RS Olahraga Nasional", type: "RS Olahraga", distance: "8.1 km", address: "Cibubur, Jakarta Timur", phone: "021-555-0202", specialty: "Pusat Cedera Olahraga Umum" },
  { id: "h4", name: "Klinik Umum 24 Jam", type: "Klinik Umum", distance: "1.2 km", address: "Jl. Akses UI, Depok", phone: "021-555-0404", specialty: "Penanganan Pertama Darurat" },
];

export default function StudentInjuryPage() {
  const router = useRouter();
  
  // State untuk melacak tahap UI
  const [selectedInjury, setSelectedInjury] = useState<string | null>(null);

  const handleSelectInjury = (id: string) => {
    setSelectedInjury(id);
  };

  const handleContact = (hospital: HospitalRecord) => {
    toast.success(`Memanggil ${hospital.name}...`, {
      description: `Nomor: ${hospital.phone}`,
      duration: 3000,
    });
  };

  const handleSubmitReport = () => {
    toast.success("Laporan Cedera Terkirim!", {
      description: "Pelatih Anda telah menerima notifikasi dan status absensi diperbarui menjadi 'Sakit'.",
      duration: 4000,
    });
    // Balik ke dashboard setelah lapor
    setTimeout(() => {
      router.push("/siswa/dashboard");
    }, 2000);
  };

  const activeHospitals = selectedInjury && HOSPITALS[selectedInjury] ? HOSPITALS[selectedInjury] : DEFAULT_HOSPITALS;
  const activeInjuryObj = INJURY_TYPES.find(i => i.id === selectedInjury);

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-24">
      {/* HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => {
              if (selectedInjury) {
                setSelectedInjury(null); // Back to step 1
              } else {
                router.back();
              }
            }}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">
              {selectedInjury ? "Rekomendasi Medis" : "Lapor Cedera"}
            </h1>
          </div>
        </div>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full space-y-6">
        
        {/* TAHAP 1: PILIH JENIS CEDERA */}
        {!selectedInjury && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-gradient-to-br from-red-500 to-rose-600 rounded-2xl p-5 text-white mb-6 shadow-lg shadow-red-500/20 relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <HeartPulse className="w-5 h-5 text-white/90" />
                  <span className="font-bold text-sm tracking-wide">Klinik & Laporan Medis</span>
                </div>
                <p className="text-xs text-red-50/90 leading-relaxed max-w-[250px]">
                  Keselamatan adalah prioritas utama. Pilih bagian tubuh yang mengalami keluhan untuk mendapatkan rujukan yang tepat.
                </p>
              </div>
              <Activity className="absolute -bottom-4 -right-4 w-32 h-32 text-white/10" />
            </div>

            <h3 className="font-bold text-slate-800 mb-3 px-1">Lokasi Keluhan / Cedera</h3>
            <div className="grid grid-cols-2 gap-3">
              {INJURY_TYPES.map((injury) => (
                <button
                  key={injury.id}
                  onClick={() => handleSelectInjury(injury.id)}
                  className="bg-white border border-slate-100 p-4 rounded-2xl flex flex-col items-center justify-center gap-3 shadow-sm hover:shadow-md hover:border-red-200 transition-all active:scale-95 group"
                >
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl border ${injury.color} group-hover:scale-110 transition-transform`}>
                    {injury.icon}
                  </div>
                  <span className="font-bold text-xs text-slate-700 text-center">
                    {injury.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* TAHAP 2: DAFTAR RUMAH SAKIT & TOMBOL LAPOR */}
        {selectedInjury && (
          <div className="animate-in fade-in slide-in-from-right-8 duration-300 space-y-6">
            
            {/* Indikator Pilihan */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl border ${activeInjuryObj?.color}`}>
                {activeInjuryObj?.icon}
              </div>
              <div className="flex-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tipe Keluhan</span>
                <h3 className="font-bold text-slate-800">{activeInjuryObj?.label}</h3>
              </div>
              <button 
                onClick={() => setSelectedInjury(null)}
                className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
              >
                Ubah
              </button>
            </div>

            {/* List Faskes */}
            <div>
              <div className="flex items-center gap-2 mb-3 px-1">
                <Stethoscope className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-slate-800">Faskes Rujukan Terdekat</h3>
              </div>
              <div className="space-y-3">
                {activeHospitals.map(hospital => (
                  <HospitalCard key={hospital.id} hospital={hospital} onContact={handleContact} />
                ))}
              </div>
            </div>

            {/* Tombol Lapor Pelatih */}
            <div className="bg-blue-600 p-1 rounded-2xl shadow-lg shadow-blue-600/30">
              <button 
                onClick={handleSubmitReport}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" />
                Ajukan Laporan ke Pelatih
              </button>
            </div>

            <div className="flex items-start gap-2 bg-slate-100/80 p-4 rounded-2xl border border-slate-200/50">
              <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Mengajukan laporan akan menonaktifkan partisipasi latihan Anda sementara waktu hingga dinyatakan pulih oleh tim medis SSB.
              </p>
            </div>
          </div>
        )}

      </div>

      <MobileDock />
    </div>
  );
}
