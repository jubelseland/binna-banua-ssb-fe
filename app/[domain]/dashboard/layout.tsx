"use client";

import React, { useEffect, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { homePathForUser, isRoleHomePath } from "@/lib/nav/role-nav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ domain?: string }>();
  const user = usePwaUserStore((state) => state.user);
  const domain = params.domain ?? "binna-banua";
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || !user) return;
    if (!isRoleHomePath(pathname)) return;
    const home = homePathForUser(domain, user);
    if (pathname !== home) router.replace(home);
  }, [domain, isMounted, pathname, router, user]);

  if (!isMounted) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
        <p className="mt-2 text-xs font-medium text-slate-400">Memuat Portal SSB...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen pb-20 relative">
      <main className="flex-1 flex flex-col">{children}</main>
      <MobileDock />
    </div>
  );
}
