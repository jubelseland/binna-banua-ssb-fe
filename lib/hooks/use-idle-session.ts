"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { usePwaUserStore } from "@/store/pwa-user-store";
import {
  IDLE_MS,
  WARN_SEC,
  useIdleSessionStore,
} from "@/store/idle-session-store";

export function useIdleSession(onExpire: () => void) {
  const pathname = usePathname();
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);
  const enabled = isAuthenticated && !pathname.includes("/auth");
  const phase = useIdleSessionStore((state) => state.phase);
  const remaining = useIdleSessionStore((state) => state.remaining);
  const onExpireRef = useRef(onExpire);
  const idleTimerRef = useRef<number>(0);
  const warnTimerRef = useRef<number>(0);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    const store = useIdleSessionStore.getState();
    if (!enabled) {
      store.stop();
      window.clearTimeout(idleTimerRef.current);
      window.clearInterval(warnTimerRef.current);
      return;
    }

    store.watch();

    const scheduleIdle = () => {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        useIdleSessionStore.getState().warn();
      }, IDLE_MS);
    };

    const onActivity = () => {
      if (useIdleSessionStore.getState().phase === "warning") return;
      scheduleIdle();
    };

    scheduleIdle();
    window.addEventListener("pointerdown", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity);
    window.addEventListener("scroll", onActivity, { capture: true, passive: true });
    window.addEventListener("touchstart", onActivity, { passive: true });

    return () => {
      window.clearTimeout(idleTimerRef.current);
      window.clearInterval(warnTimerRef.current);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("scroll", onActivity, true);
      window.removeEventListener("touchstart", onActivity);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || phase !== "warning") {
      window.clearInterval(warnTimerRef.current);
      return;
    }

    warnTimerRef.current = window.setInterval(() => {
      useIdleSessionStore.getState().tick();
    }, 1000);

    return () => window.clearInterval(warnTimerRef.current);
  }, [enabled, phase]);

  useEffect(() => {
    if (enabled && phase === "warning" && remaining <= 0) {
      onExpireRef.current();
    }
  }, [enabled, phase, remaining]);

  return {
    enabled,
    warning: enabled && phase === "warning",
    remaining: phase === "warning" ? remaining : WARN_SEC,
    stay: () => {
      useIdleSessionStore.getState().stay();
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = window.setTimeout(() => {
        useIdleSessionStore.getState().warn();
      }, IDLE_MS);
    },
  };
}
