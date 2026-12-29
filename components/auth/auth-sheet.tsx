import { ArrowLeft } from "lucide-react";

/** Kartu putih di bawah foto pada layar login dan lupa kata sandi. */
export const AUTH_CARD_CLASS =
  "auth-card w-full shrink-0 rounded-t-[28px] bg-white px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-slate-800 shadow-[0_-8px_30px_rgba(0,0,0,0.2)]";

export function AuthBackRow({
  onBack,
  label = "Kembali",
}: {
  onBack: () => void;
  label?: string;
}) {
  return (
    <div className="auth-back-row shrink-0 px-5 flex items-center justify-between text-white">
      <button
        type="button"
        onClick={onBack}
        className="p-2 rounded-full bg-black/25 hover:bg-black/35 active:scale-95 text-white transition-all duration-150 backdrop-blur-md"
        aria-label={label}
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <div className="w-9" />
    </div>
  );
}

export function AuthLogo({ className = "text-2xl" }: { className?: string }) {
  return (
    <h2
      className={`auth-logo font-black italic tracking-wider uppercase text-white drop-shadow-md ${className}`}
    >
      BINNA BANUA
    </h2>
  );
}
