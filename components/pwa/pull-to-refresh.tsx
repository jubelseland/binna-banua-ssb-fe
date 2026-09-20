"use client";

import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { usePullToRefresh } from "@/lib/hooks/use-pull-to-refresh";

const SKIP_PREFIXES = ["/auth", "/scan-qr", "/kamera"];

function shouldSkip(pathname: string | null) {
  if (!pathname) return false;
  return SKIP_PREFIXES.some((prefix) => pathname.includes(prefix));
}

function RefreshMark({
  progress,
  spinning,
}: {
  progress: number;
  spinning: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const arc = Math.max(0.12, Math.min(1, progress)) * 88;

  return (
    <span className="relative flex size-11 items-center justify-center">
      <motion.span
        className="absolute inset-0 rounded-full border-2 border-white/25 border-t-white/90"
        animate={
          spinning && !reduceMotion
            ? { rotate: 360 }
            : { rotate: progress * 280 }
        }
        transition={
          spinning && !reduceMotion
            ? { duration: 0.85, ease: "linear", repeat: Infinity }
            : { duration: 0 }
        }
      />
      <motion.svg
        viewBox="0 0 40 40"
        className="size-6"
        aria-hidden="true"
        animate={
          spinning && !reduceMotion
            ? { rotate: -360, scale: [1, 1.08, 1] }
            : { rotate: progress * -160, scale: 0.86 + progress * 0.14 }
        }
        transition={
          spinning && !reduceMotion
            ? {
                rotate: { duration: 1.05, ease: "linear", repeat: Infinity },
                scale: { duration: 0.9, ease: "easeInOut", repeat: Infinity },
              }
            : { duration: 0 }
        }
      >
        <circle
          cx="20"
          cy="20"
          r="13"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="2.6"
        />
        <circle
          cx="20"
          cy="20"
          r="13"
          fill="none"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray={`${arc} 82`}
          transform="rotate(-90 20 20)"
        />
        <path
          d="M20 9.8c-5.6 0-10.2 4.6-10.2 10.2M20 9.8l-3.1 3M20 9.8l3.1 3M20 30.2c5.6 0 10.2-4.6 10.2-10.2M20 30.2l-3.1-3M20 30.2l3.1-3"
          fill="none"
          stroke="white"
          strokeWidth="2.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>
    </span>
  );
}

export function PullToRefresh() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const disabled = shouldSkip(pathname);

  const { pull, progress, status, refreshing } = usePullToRefresh({
    disabled,
    onRefresh: async () => {
      await Promise.all([
        queryClient.invalidateQueries(),
        Promise.resolve(router.refresh()),
      ]);
      await new Promise((resolve) => window.setTimeout(resolve, reduceMotion ? 80 : 380));
    },
  });

  const visible = !disabled && (pull > 4 || refreshing);
  const y = Math.max(0, pull);

  return (
    <div
      aria-hidden={!visible}
      className="pointer-events-none fixed top-0 left-1/2 z-70 w-full max-w-md -translate-x-1/2 flex justify-center"
      style={{ paddingTop: "calc(var(--safe-top) + 6px)" }}
    >
      <motion.div
        className="flex size-12 items-center justify-center rounded-full bg-[#0D47A1] shadow-[0_10px_28px_rgba(13,71,161,0.38)] ring-2 ring-white/80"
        initial={false}
        animate={{
          opacity: visible ? 1 : 0,
          y: visible ? y : -28,
          scale: visible ? (status === "armed" && !refreshing ? 1.06 : 1) : 0.72,
        }}
        transition={
          reduceMotion
            ? { duration: 0.01 }
            : refreshing
              ? { type: "spring", stiffness: 280, damping: 22 }
              : { type: "spring", stiffness: 420, damping: 32 }
        }
        role="status"
        aria-live="polite"
        aria-label={refreshing ? "Memuat ulang" : "Tarik untuk memuat ulang"}
      >
        <RefreshMark progress={refreshing ? 1 : progress} spinning={refreshing} />
      </motion.div>
    </div>
  );
}
