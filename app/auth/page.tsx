/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { User, Lock, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";
import { EyeIcon } from "@/components/ui/eye";
import { EyeOffIcon } from "@/components/ui/eye-off";
import { useLogin } from "@/lib/auth/use-login";
import { loginInputSchema } from "@/lib/api/auth/auth.schemas";
import { PasskeyLoginButton } from "@/components/auth/passkey-login-button";
import { hasPlatformPasskey } from "@/lib/auth/webauthn";
import { usePasskeyDeviceStore } from "@/store/passkey-device-store";
import { useTranslation } from "@/store/i18n-store";

import { authService } from "@/lib/api/auth/auth.service";

export default function AuthPage() {
  const login = useLogin();
  const { t } = useTranslation();
  const accounts = usePasskeyDeviceStore((state) => state.accounts);
  const lastUserId = usePasskeyDeviceStore((state) => state.lastUserId);
  const enrolledAccounts = accounts.filter((item) => item.credentialId);
  const lastAccount =
    enrolledAccounts.find((item) => item.userId === lastUserId) ??
    enrolledAccounts[0];
  const otherAccounts = enrolledAccounts.filter(
    (item) => item.userId !== lastAccount?.userId,
  );
  const [platformPasskey, setPlatformPasskey] = useState(false);
  const [view, setView] = useState<
    "welcome" | "form" | "forgot-password" | "reset-password"
  >("welcome");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    password?: string;
  }>({});

  // Lupa Password State
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    void hasPlatformPasskey().then(setPlatformPasskey);
  }, []);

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

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      toast.error("Gagal", { description: "Email harus diisi" });
      return;
    }
    try {
      setIsResetting(true);
      const res = await authService.forgotPassword(forgotEmail);
      if (res.data?.token) {
        setResetToken(res.data.token);
        setView("reset-password");
        toast.success("Berhasil", {
          description: "Token reset diterima (Staging Mode)",
        });
      } else {
        toast.error("Gagal", {
          description: "Token tidak ditemukan di respon",
        });
      }
    } catch (error: any) {
      toast.error("Gagal mengirim email reset", { description: error.message });
    } finally {
      setIsResetting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Gagal", { description: "Konfirmasi password tidak cocok" });
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Gagal", { description: "Password minimal 6 karakter" });
      return;
    }
    try {
      setIsResetting(true);
      await authService.resetPassword({
        token: resetToken,
        email: forgotEmail,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      toast.success("Berhasil", {
        description: "Password berhasil diubah. Silakan login.",
      });
      setView("form");
      setPassword(newPassword);
      setUsername(forgotEmail);
    } catch (error: any) {
      toast.error("Gagal reset password", { description: error.message });
    } finally {
      setIsResetting(false);
    }
  };

  const ctaPad =
    "pb-[calc(var(--safe-bottom)+var(--browser-chrome)+1rem)]";
  const sheetClass =
    "auth-sheet relative z-10 mt-auto shrink-0 bg-white text-slate-800 rounded-t-[32px] px-6 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-2xl border-t border-slate-100";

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
    <div className="auth-screen relative flex min-h-0 w-full flex-col overflow-hidden bg-white font-sans select-none overscroll-none">
      {/* BACKGROUND IMAGE FROM PUBLIC FOLDER */}
      <div
        className={`absolute inset-0 bg-[url('/img1.jpeg')] bg-cover bg-center transition-all duration-700 pointer-events-none ${
          view === "form"
            ? "scale-105 blur-[6px] brightness-50"
            : "scale-100 brightness-90"
        }`}
      />
      {/* Gradient overlays agar teks selalu terbaca kontras tajam */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-slate-900/30 to-slate-900/50 pointer-events-none" />
      {/* Solid white floor under form sheets — hides PWA root/safe-area gray seam */}
      {view !== "welcome" ? (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[45%] bg-white"
          aria-hidden
        />
      ) : null}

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
                {lastAccount ? (
                  <>
                    <PasskeyLoginButton
                      account={lastAccount}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 font-extrabold tracking-wide text-slate-900 shadow-[0_8px_30px_rgba(255,255,255,0.15)] transition-all duration-200 hover:bg-slate-100 active:scale-[0.98] disabled:opacity-70"
                    />
                    {otherAccounts.map((item) => (
                      <PasskeyLoginButton
                        key={item.userId}
                        account={item}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 py-3 text-sm font-extrabold text-white transition-all active:scale-[0.98] disabled:opacity-70"
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() => setView("form")}
                      className="w-full text-center text-xs font-semibold text-white/80 underline-offset-4 hover:underline"
                    >
                      {t("passkey_use_other_account")}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setView("form")}
                      className="w-full bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-900 font-bold py-3.5 rounded-2xl shadow-[0_8px_30px_rgba(255,255,255,0.15)] transition-all duration-200 cursor-pointer"
                    >
                      <span className="text-sm tracking-wide font-extrabold uppercase">
                        Log In
                      </span>
                    </button>
                    {platformPasskey ? (
                      <PasskeyLoginButton className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 py-3 text-sm font-extrabold text-white transition-all active:scale-[0.98] disabled:opacity-70" />
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: SLIDE-UP LOGIN FORM (MODAL SHEET) */}
      {view === "form" && (
        <div className="auth-form-view relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none pt-[calc(var(--safe-top)+0.5rem)]">
          <div className="auth-back-row shrink-0 px-6 flex items-center justify-between text-white">
            <button
              type="button"
              onClick={() => setView("welcome")}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white transition-all duration-150 backdrop-blur-md"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-xs uppercase tracking-widest font-extrabold text-slate-200"></span>
            <div className="w-9" />
          </div>

          <div className="auth-hero pointer-events-none min-h-0 flex-1 overflow-hidden text-center px-6 flex flex-col items-center justify-center">
            <h2 className="text-2xl font-black italic tracking-wider uppercase text-white drop-shadow-md">
              BINNA BANUA
            </h2>
            <p className="text-xs text-slate-200 mt-1 font-light">
              Enter your credentials to continue your activity
            </p>
          </div>

          <div
            className={`${sheetClass} z-[2]`}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div className="auth-sheet-handle w-12 h-1 bg-slate-200 rounded-full mx-auto mb-4" />
            <form onSubmit={handleLogin} className="space-y-3">
              {/* Input Username / Email / NISN / NIP */}
              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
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

              {/* Input Password */}
              <div>
                <div className="flex items-center justify-between ml-1 mb-1">
                  <label className="text-xs font-bold text-slate-600">
                    Kata sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => setView("forgot-password")}
                    className="text-[11px] text-sky-600 font-semibold hover:underline focus:outline-none"
                  >
                    Forgot Password?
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

              {/* Tombol Submit Utama - Langsung Berfungsi */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-md hover:shadow-lg flex items-center justify-center space-x-2 transition-all duration-150 cursor-pointer disabled:opacity-70"
                >
                  <span className="text-sm font-extrabold tracking-wide uppercase">
                    {isLoading ? "Loading Portal..." : "Login Now"}
                  </span>
                  {!isLoading && (
                    <ArrowRight className="w-4 h-4 text-sky-100" />
                  )}
                </button>
              </div>
            </form>
            {/* <div className="mt-5 text-center">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Demo: <span className="font-semibold text-slate-500">pemain</span>,{" "}
                <span className="font-semibold text-slate-500">orangtua</span>, atau{" "}
                <span className="font-semibold text-slate-500">pelatih</span> / password
              </p>
            </div> */}
          </div>
        </div>
      )}

      {/* VIEW 3: FORGOT PASSWORD */}
      {view === "forgot-password" && (
        <div className="auth-form-view relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none pt-[calc(var(--safe-top)+0.5rem)]">
          <div className="auth-back-row shrink-0 px-6 flex items-center justify-between text-white">
            <button
              type="button"
              onClick={() => setView("form")}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white transition-all duration-150 backdrop-blur-md"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-xs uppercase tracking-widest font-extrabold text-slate-200">
              Forgot Password
            </span>
            <div className="w-9" />
          </div>

          <div className="auth-hero pointer-events-none min-h-0 flex-1 overflow-hidden text-center px-6 flex flex-col items-center justify-center">
            <h2 className="text-2xl font-black italic tracking-wider uppercase text-white drop-shadow-md">
              ACCOUNT RECOVERY
            </h2>
            <p className="text-xs text-slate-200 mt-1 font-light">
              Enter your email to reset your password
            </p>
          </div>

          <div
            className={`${sheetClass} z-[2]`}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div className="auth-sheet-handle w-12 h-1 bg-slate-200 rounded-full mx-auto mb-4" />

            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  Your Account Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="e.g. user@example.com"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={isResetting}
                  className="w-full bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-md hover:shadow-lg flex items-center justify-center space-x-2 transition-all duration-150 cursor-pointer disabled:opacity-70"
                >
                  <span className="text-sm font-extrabold tracking-wide uppercase">
                    {isResetting ? "Processing..." : "Send Reset Code"}
                  </span>
                  {!isResetting && (
                    <ArrowRight className="w-4 h-4 text-sky-100" />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 4: RESET PASSWORD (Setelah dapat token) */}
      {view === "reset-password" && (
        <div className="auth-form-view relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none pt-[calc(var(--safe-top)+0.5rem)]">
          <div className="auth-back-row shrink-0 px-6 flex items-center justify-between text-white">
            <button
              type="button"
              onClick={() => setView("forgot-password")}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white transition-all duration-150 backdrop-blur-md"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-xs uppercase tracking-widest font-extrabold text-slate-200">
              Create New Password
            </span>
            <div className="w-9" />
          </div>

          <div className="auth-hero pointer-events-none min-h-0 flex-1 overflow-hidden text-center px-6 flex flex-col items-center justify-center">
            <h2 className="text-xl font-black tracking-wider text-white drop-shadow-md">
              CODE RECEIVED
            </h2>
            <p className="text-xs text-slate-200 mt-1 font-light">
              Enter your new password below
            </p>
          </div>

          <div
            className={`${sheetClass} z-[2]`}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div className="auth-sheet-handle w-12 h-1 bg-slate-200 rounded-full mx-auto mb-4" />

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-12 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400"
                  >
                    {showPassword ? (
                      <EyeOffIcon size={18} />
                    ) : (
                      <EyeIcon size={18} />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 ml-1 mb-1 block">
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-12 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={isResetting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold py-3.5 rounded-xl shadow-md flex items-center justify-center space-x-2 transition-all duration-150 disabled:opacity-70"
                >
                  <span className="text-sm font-extrabold tracking-wide uppercase">
                    {isResetting ? "Saving..." : "Save Password"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
