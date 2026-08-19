"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { User, Lock, ArrowRight, X, Sparkles } from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  // State alur: "welcome" = layar pembuka dengan foto full, "form" = modal/sheet form login naik
  const [view, setView] = useState<"welcome" | "form">("welcome");
  const [isLoading, setIsLoading] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);

    toast.success("Login Berhasil!", {
      description: "Selamat datang di Portal PWA!",
      duration: 1500,
    });

    setTimeout(() => {
      router.push("/binna-banua/dashboard/siswa");
    }, 350);
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden bg-slate-950 font-sans select-none">
      {/* BACKGROUND IMAGE FROM PUBLIC FOLDER */}
      <div
        className={`absolute inset-0 bg-[url('/img1.jpeg')] bg-cover bg-center transition-all duration-700 pointer-events-none ${
          view === "form" ? "scale-105 blur-[6px] brightness-50" : "scale-100 brightness-90"
        }`}
      />
      {/* Gradient overlays agar teks selalu terbaca kontras tajam */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/30 to-slate-900/50 pointer-events-none" />

      {/* VIEW 1: WELCOME / LANDING SCREEN */}
      {view === "welcome" && (
        <div className="relative z-10 flex-1 flex flex-col justify-between p-7 text-white animate-in fade-in duration-300">
          {/* Top Title / Branding */}
          <div className="pt-12 text-center flex flex-col items-center">
            <span className="text-3xl sm:text-4xl font-black tracking-wider uppercase italic drop-shadow-md">
              BINNA BANUA
            </span>
            <div className="mt-1 flex items-center space-x-1 bg-white/15 backdrop-blur-md px-3 py-0.5 rounded-full border border-white/20">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span className="text-[10px] uppercase tracking-widest font-semibold text-white">
                Football Academy
              </span>
            </div>
          </div>

          {/* Bottom Call to Action */}
          <div className="pb-6 text-center flex flex-col items-center space-y-6">
            <div className="space-y-1.5 max-w-xs">
              <h2 className="text-2xl font-bold tracking-tight text-white drop-shadow">
                Wujudkan Mimpimu.
              </h2>
              <p className="text-xs text-slate-200/90 font-light leading-relaxed drop-shadow">
                Pantang menyerah di setiap latihan. Pantau jadwal dan rapor pemain dalam satu genggaman.
              </p>
            </div>

            <div className="w-full space-y-3 pt-2">
              {/* Tombol Log In Putih Utama */}
              <button
                onClick={() => setView("form")}
                className="w-full bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-900 font-bold py-3.5 rounded-2xl shadow-[0_8px_30px_rgba(255,255,255,0.15)] transition-all duration-200 cursor-pointer"
              >
                <span className="text-sm tracking-wide font-extrabold uppercase">
                  Log In
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: SLIDE-UP LOGIN FORM (MODAL SHEET) */}
      {view === "form" && (
        <div className="relative z-10 flex-1 flex flex-col justify-between pt-8 animate-in fade-in duration-300">
          {/* Top Bar with Close Button & Title */}
          <div className="px-6 flex items-center justify-between text-white">
            <button
              onClick={() => setView("welcome")}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white transition-all duration-150 backdrop-blur-md"
              aria-label="Kembali"
            >
              <X className="w-5 h-5" />
            </button>
            <span className="text-xs uppercase tracking-widest font-extrabold text-slate-200">
              Masuk Portal PWA
            </span>
            <div className="w-9" /> {/* Spacer untuk keseimbangan tengah */}
          </div>

          {/* Center Branding Reminder */}
          <div className="text-center px-6 my-auto py-4">
            <h2 className="text-2xl font-black italic tracking-wider uppercase text-white drop-shadow-md">
              BINNA BANUA
            </h2>
            <p className="text-xs text-slate-200 mt-1 font-light">
              Masukkan identitas untuk melanjutkan aktivitas Anda
            </p>
          </div>

          {/* BOTTOM SHEET CARD - FORM CLEAN, ELEGAN, DAN TIDAK COPY-PASTE PEACH */}
          <div className="bg-white text-slate-800 rounded-t-[32px] sm:rounded-3xl p-7 shadow-2xl border-t border-slate-100 mt-auto animate-in slide-in-from-bottom duration-300 sm:mx-4 sm:mb-4">
            <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-6" /> {/* Handle strip ala iOS */}

            <form onSubmit={handleLogin} className="space-y-4">
              {/* Input Username / Email */}
              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  Username atau Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username Anda..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Input Password */}
              <div>
                <div className="flex items-center justify-between ml-1 mb-1">
                  <label className="text-xs font-bold text-slate-600">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => toast.info("Fitur pemulihan sandi dapat dikontak melalui pelatih.")}
                    className="text-[11px] text-sky-600 font-semibold hover:underline focus:outline-none"
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Tombol Submit Utama - Langsung Berfungsi */}
              <div className="pt-3">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-md hover:shadow-lg flex items-center justify-center space-x-2 transition-all duration-150 cursor-pointer disabled:opacity-70"
                >
                  <span className="text-sm font-extrabold tracking-wide uppercase">
                    {isLoading ? "Memuat Portal..." : "Masuk Sekarang"}
                  </span>
                  {!isLoading && <ArrowRight className="w-4 h-4 text-sky-100" />}
                </button>
              </div>
            </form>

            <div className="mt-5 text-center">
              <p className="text-[11px] text-slate-400">
                Tekan masuk tanpa isi kolom untuk langsung mengakses tes dashboard.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
