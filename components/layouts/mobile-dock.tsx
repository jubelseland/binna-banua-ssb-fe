"use client";

import React from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { getDockTabs, isDockTabActive } from "@/lib/nav/role-nav";

export function MobileDock() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ domain?: string }>();
  const role = usePwaUserStore((state) => state.user?.role) ?? "student";
  const domain = params.domain ?? "binna-banua";
  const tabs = getDockTabs(domain, role);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pointer-events-none">
      <div className="w-full max-w-md pointer-events-auto bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-4 py-2 flex justify-around items-center rounded-t-2xl">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = isDockTabActive(tab, pathname);

          return (
            <button
              key={tab.id}
              onClick={() => router.push(tab.path)}
              className="flex flex-col items-center justify-center py-1 px-3 relative w-16 group outline-none cursor-pointer"
            >
              <div className="relative">
                <Icon
                  className={`w-6 h-6 transition-transform duration-200 ${
                    isActive
                      ? "text-sky-500 scale-110"
                      : "text-slate-400 group-hover:text-slate-600"
                  }`}
                />
                {tab.hasBadge && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-sky-500 rounded-full ring-2 ring-white animate-pulse" />
                )}
              </div>
              <span
                className={`text-[11px] mt-1 font-medium tracking-tight ${
                  isActive ? "text-sky-500 font-semibold" : "text-slate-400"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
