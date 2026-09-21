"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { usePwaUserStore, hasAuthSession } from "@/store/pwa-user-store";
import { tokenStore } from "@/lib/auth/token";
import { homePathForUser } from "@/lib/nav/role-nav";
import { IdleSessionHost } from "@/components/auth/idle-session-host";

export function AuthGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthRoute = pathname.includes("/auth");
  const [hydrated, setHydrated] = useState(false);
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);

  useEffect(() => {
    const finish = () => setHydrated(true);
    if (usePwaUserStore.persist.hasHydrated()) finish();
    const unsub = usePwaUserStore.persist.onFinishHydration(finish);
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    const sessionOk = hasAuthSession();
    if (isAuthenticated && !tokenStore.get()) {
      usePwaUserStore.getState().clearSession();
    }

    if (isAuthRoute && sessionOk) {
      const user = usePwaUserStore.getState().user;
      router.replace(user ? homePathForUser(user) : `/siswa/dashboard`);
      return;
    }

    if (!isAuthRoute && !sessionOk) {
      router.replace(`/auth`);
    }
  }, [hydrated, isAuthRoute, isAuthenticated, router]);

  if (!hydrated) {
    return (
      <div
        className="flex flex-col min-h-screen items-center justify-center bg-slate-50"
        suppressHydrationWarning
      >
        <div
          className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"
          suppressHydrationWarning
        />
        <p className="mt-2 text-xs font-medium text-slate-400" suppressHydrationWarning>
          Memuat Portal SSB...
        </p>
      </div>
    );
  }

  if (!isAuthRoute && !hasAuthSession()) {
    return (
      <div
        className="flex flex-col min-h-screen items-center justify-center bg-slate-50"
        suppressHydrationWarning
      >
        <div
          className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"
          suppressHydrationWarning
        />
        <p className="mt-2 text-xs font-medium text-slate-400" suppressHydrationWarning>
          Mengalihkan ke login...
        </p>
      </div>
    );
  }

  return (
    <>
      {children}
      <IdleSessionHost />
    </>
  );
}
