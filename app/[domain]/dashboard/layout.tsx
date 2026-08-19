"use client";

import React, { useEffect, useState } from "react";
import { MobileDock } from "@/components/layouts/mobile-dock";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Pattern isMounted dari referensi untuk mencegah hydration mismatch saat cek auth/store
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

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
