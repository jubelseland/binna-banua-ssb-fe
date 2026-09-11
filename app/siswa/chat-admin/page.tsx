"use client";

import React from "react";
import { ArrowLeft, Headphones, MessageCircle } from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useSectionBack } from "@/lib/nav/use-section-back";

export default function ChatAdminPage() {
  const { goBack } = useSectionBack();

  // Fungsi untuk membuka WhatsApp
  const handleOpenWhatsApp = () => {
    // Nomor dummy admin SSB
    const phoneNumber = "6281234567890";
    const text = encodeURIComponent("Halo Admin SSB Binna Banua, saya ingin bertanya mengenai...");
    window.open(`https://wa.me/${phoneNumber}?text=${text}`, "_blank");
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-8">
      {/* HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center space-x-3.5">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-900 leading-tight">
          Pusat Bantuan
        </h1>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full mt-4">
        
        {/* CARD UTAMA */}
        <div className="bg-white rounded-[32px] p-8 shadow-sm border border-slate-100 flex flex-col items-center text-center relative overflow-hidden">
          
          {/* Ornamen Latar Belakang agar lebih sporty */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-50 rounded-full blur-3xl opacity-60"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-emerald-50 rounded-full blur-3xl opacity-60"></div>

          {/* Ikon Headset dengan style elegan */}
          <div className="relative z-10 w-24 h-24 bg-gradient-to-br from-blue-50 to-emerald-50 rounded-full flex items-center justify-center mb-6 shadow-inner border border-white">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm">
              <Headphones className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          {/* Judul & Deskripsi */}
          <h2 className="relative z-10 text-xl font-black text-slate-900 mb-3 tracking-tight">
            Layanan Bantuan<br />Admin SSB
          </h2>
          <p className="relative z-10 text-sm text-slate-500 leading-relaxed mb-8 px-2">
            Tombol di bawah ini akan mengarahkan Anda langsung ke <strong>WhatsApp Admin SSB Binna Banua</strong>. Gunakan layanan ini untuk informasi jadwal latihan, SPP, pendaftaran turnamen, atau kendala aplikasi.
          </p>

          {/* Tombol WhatsApp */}
          <button
            onClick={handleOpenWhatsApp}
            className="relative z-10 w-full bg-[#25D366] hover:bg-[#1DA851] text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-[#25D366]/30"
          >
            <MessageCircle className="w-5 h-5" />
            Hubungi via WhatsApp
          </button>

          {/* Jam Operasional */}
          <div className="relative z-10 mt-6 pt-5 border-t border-slate-100 w-full">
            <span className="text-[11px] font-medium text-slate-400">
              Jam operasional Admin: Senin - Jumat (08:00 - 17:00 WIB)
            </span>
          </div>
          
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
