"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { User, Lock, ArrowRight, X, Sparkles } from "lucide-react";
import { EyeIcon } from "@/components/ui/eye";
import { EyeOffIcon } from "@/components/ui/eye-off";
import { useLogin } from "@/lib/auth/use-login";
import { loginInputSchema } from "@/lib/auth/schemas";

export default function AuthPage() {
  const login = useLogin();
  const [view, setView] = useState<"welcome" | "form">("welcome");
  const [roleMode, setRoleMode] = useState<"siswa" | "pelatih">("siswa");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const parsed = loginInputSchema.safeParse({ username, password });
    if (!parsed.success) {
      const next: { username?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (key === "username" || key === "password") next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setFieldErrors({});
    login.mutate(parsed.data, {
      onSuccess: ({ user }) => {
        toast.success("Login Berhasil!", {
          description: `Selamat datang, ${user.name}.`,
          duration: 1500,
        });
      },
      onError: (error) => {
        toast.error("Gagal masuk", {
          description: error.message,
          duration: 2200,
        });
      },
    });
  };

  const isLoading = login.isPending;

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
              {/* TOGGLE ROLE */}
              <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => setRoleMode("siswa")}
                  className={`flex-1 text-xs font-bold py-2.5 rounded-lg transition-all ${
                    roleMode === "siswa" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Siswa / Wali
                </button>
                <button
                  type="button"
                  onClick={() => setRoleMode("pelatih")}
                  className={`flex-1 text-xs font-bold py-2.5 rounded-lg transition-all ${
                    roleMode === "pelatih" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  Pelatih / Guru
                </button>
              </div>

              {/* Input Username / Email */}
              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  {roleMode === "siswa" ? "NISN Siswa" : "NIP atau Email"}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (fieldErrors.username) setFieldErrors((prev) => ({ ...prev, username: undefined }));
                    }}
                    autoComplete="username"
                    placeholder={roleMode === "siswa" ? "Contoh: 00548291..." : "Contoh: coach@binnabanua.com..."}
                    className={`w-full bg-slate-50 border rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all ${
                      fieldErrors.username ? "border-rose-400" : "border-slate-200"
                    }`}
                  />
                </div>
                {fieldErrors.username && (
                  <p className="mt-1.5 ml-1 text-[11px] font-medium text-rose-500">{fieldErrors.username}</p>
                )}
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
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className={`w-full bg-slate-50 border rounded-xl pl-11 pr-12 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all ${
                      fieldErrors.password ? "border-rose-400" : "border-slate-200"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((open) => !open)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPassword ? (
                      <EyeOffIcon size={18} className="flex items-center" />
                    ) : (
                      <EyeIcon size={18} className="flex items-center" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 ml-1 text-[11px] font-medium text-rose-500">{fieldErrors.password}</p>
                )}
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
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Demo: <span className="font-semibold text-slate-500">pemain</span>,{" "}
                <span className="font-semibold text-slate-500">orangtua</span>, atau{" "}
                <span className="font-semibold text-slate-500">pelatih</span> / password
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
