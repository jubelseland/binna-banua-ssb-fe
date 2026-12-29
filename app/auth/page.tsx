"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { User, Lock, ArrowRight, Sparkles } from "lucide-react";
import { EyeIcon } from "@/components/ui/eye";
import { EyeOffIcon } from "@/components/ui/eye-off";
import {
  AUTH_CARD_CLASS,
  AuthBackRow,
  AuthLogo,
} from "@/components/auth/auth-sheet";
import { PasswordRecovery } from "@/components/auth/password-recovery";
import { useLogin } from "@/lib/auth/use-login";
import { loginInputSchema } from "@/lib/api/auth/auth.schemas";
import { formatAuthErrorMessage } from "@/lib/auth/auth-error-message";
import { emailFromLoginIdentifier } from "@/lib/auth/password-reset";

export default function AuthPage() {
  const login = useLogin();
  const [view, setView] = useState<"welcome" | "form" | "recovery">(
    "welcome",
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    password?: string;
  }>({});

  /** Email lupa kata sandi bertahan saat pengguna bolak-balik ke form login. */
  const [recoveryEmail, setRecoveryEmail] = useState("");

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const parsed = loginInputSchema.safeParse({
      username,
      password,
    });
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
        toast.success("Berhasil masuk", {
          description: `Selamat datang, ${user.name}.`,
          duration: 1500,
        });
      },
      onError: (error) => {
        toast.error("Gagal masuk", {
          description: formatAuthErrorMessage(error),
          duration: 3500,
        });
      },
    });
  };

  const isLoading = login.isPending;

  const openForgotPassword = () => {
    if (!recoveryEmail) setRecoveryEmail(emailFromLoginIdentifier(username));
    setView("recovery");
  };

  const handleRecovered = ({
    email,
    password: newPassword,
  }: {
    email: string;
    password: string;
  }) => {
    setUsername(email);
    setPassword(newPassword);
    setFieldErrors({});
    setView("form");
  };

  const ctaPad =
    "pb-[calc(var(--safe-bottom)+var(--browser-chrome)+1rem)]";
  useEffect(() => {
    if (view === "welcome") return;
    window.history.pushState({ authSheet: view }, "");
    const onPop = () => {
      window.history.pushState({ authSheet: view }, "");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [view]);

  return (
    <div className="auth-screen flex min-h-0 w-full flex-col overflow-hidden font-sans select-none overscroll-none">
      {/* Full-bleed photo — slight blur on form views, never solid black */}
      <div
        className={`absolute inset-0 bg-[url('/img1.jpeg')] bg-cover bg-center pointer-events-none ${
          view === "welcome"
            ? "scale-100 brightness-90"
            : "scale-105 brightness-[0.78] blur-[2.5px]"
        }`}
      />
      <div
        className={`absolute inset-0 pointer-events-none ${
          view === "welcome"
            ? "bg-gradient-to-t from-black/50 via-slate-900/20 to-slate-900/35"
            : "bg-black/25"
        }`}
      />

      {/* VIEW 1: WELCOME / LANDING SCREEN */}
      {view === "welcome" && (
        <div className="relative z-10 flex min-h-0 flex-1 flex-col px-7 pt-[calc(var(--safe-top)+0.75rem)] text-white animate-in fade-in duration-300">
          {/* Top Title / Branding */}
          <div className="text-center flex flex-col items-center">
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

          <div className="min-h-0 flex-1" />

          {/* In-flow CTA — sits above Safari/Chrome toolbar, not under it */}
          <div
            className={`-mx-7 px-7 pt-10 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent ${ctaPad}`}
          >
            <div className="text-center flex flex-col items-center space-y-5">
              <div className="space-y-1.5 max-w-sm px-4">
                <h2 className="text-xl font-bold tracking-tight text-white drop-shadow">
                  Make Your Dreams Come True.
                </h2>
                <p className="text-xs text-slate-200/90 font-light leading-relaxed drop-shadow">
                  Never give up in every training. Let&apos;s join Binna Banua
                  to make your dreams come true.
                </p>
              </div>

              <div className="w-full space-y-3 pt-2">
                <button
                  type="button"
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
        </div>
      )}

      {/* VIEW 2: form di bawah + float + padding; foto full di belakang */}
      {view === "form" && (
        <div className="auth-form-view relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none pt-[calc(var(--safe-top)+0.5rem)]">
          <AuthBackRow onBack={() => setView("welcome")} />

          <div className="auth-hero pointer-events-none shrink-0 flex flex-col items-center justify-start px-5 pt-6 pb-4 text-center">
            <AuthLogo />
            <p className="text-xs text-white/90 mt-1 font-light drop-shadow">
              Masuk untuk melanjutkan aktivitasmu
            </p>
          </div>

          <div className="min-h-0 flex-1" />

          <div
            className={AUTH_CARD_CLASS}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="text-xs font-bold text-slate-600 ml-1 mb-1 block"
                >
                  Email / NIK / Username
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
                      if (fieldErrors.username)
                        setFieldErrors((prev) => ({
                          ...prev,
                          username: undefined,
                        }));
                    }}
                    name="login"
                    id="login-identifier"
                    autoComplete="username"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="Email, NIK, atau username..."
                    className={`w-full bg-slate-50 border rounded-xl pl-11 pr-4 py-3.5 text-sm normal-case text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all ${
                      fieldErrors.username
                        ? "border-rose-400"
                        : "border-slate-200"
                    }`}
                  />
                </div>
                {fieldErrors.username && (
                  <p className="mt-1.5 ml-1 text-[11px] font-medium text-rose-500">
                    {fieldErrors.username}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between ml-1 mb-1">
                  <label
                    htmlFor="login-secret"
                    className="text-xs font-bold text-slate-600"
                  >
                    Kata sandi
                  </label>
                  <button
                    type="button"
                    onClick={openForgotPassword}
                    className="text-[11px] text-sky-600 font-semibold hover:underline focus:outline-none"
                  >
                    Lupa kata sandi?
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
                      if (fieldErrors.password)
                        setFieldErrors((prev) => ({
                          ...prev,
                          password: undefined,
                        }));
                    }}
                    name="kata_sandi"
                    id="login-secret"
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="kata sandi akun ini"
                    className={`w-full bg-slate-50 border rounded-xl pl-11 pr-12 py-3.5 text-sm normal-case text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all ${
                      fieldErrors.password
                        ? "border-rose-400"
                        : "border-slate-200"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((open) => !open)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    aria-label={
                      showPassword
                        ? "Sembunyikan password"
                        : "Tampilkan password"
                    }
                  >
                    {showPassword ? (
                      <EyeOffIcon size={18} className="flex items-center" />
                    ) : (
                      <EyeIcon size={18} className="flex items-center" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 ml-1 text-[11px] font-medium text-rose-500">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-md hover:shadow-lg flex items-center justify-center space-x-2 transition-all duration-150 cursor-pointer disabled:opacity-70"
                >
                  <span className="text-sm font-extrabold tracking-wide uppercase">
                    {isLoading ? "Sedang masuk…" : "Masuk sekarang"}
                  </span>
                  {!isLoading && (
                    <ArrowRight className="w-4 h-4 text-sky-100" />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {view === "recovery" && (
        <PasswordRecovery
          email={recoveryEmail}
          onEmailChange={setRecoveryEmail}
          onExit={() => setView("form")}
          onRecovered={handleRecovered}
        />
      )}
    </div>
  );
}
