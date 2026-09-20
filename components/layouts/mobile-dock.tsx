"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { getDockTabs, isDockTabActive, shouldShowMobileDock } from "@/lib/nav/role-nav";
import { ScanFace, QrCode } from "lucide-react";
import { useNotificationUnreadCount } from "@/lib/api/notifications/use-notifications";
import { useTranslation } from "@/store/i18n-store";

export function MobileDock() {
  const router = useRouter();
  const pathname = usePathname();
  const user = usePwaUserStore((state) => state.user);
  const role = user?.role ?? "student";
  const tabs = getDockTabs(role);
  const { t } = useTranslation();
  const { data: unreadCount = 0 } = useNotificationUnreadCount();

  if (!shouldShowMobileDock(pathname, role)) {
    return null;
  }

  const isStaffOrCoachRole =
    role === "teacher" ||
    role === "pelatih" ||
    role === "employee" ||
    role === "admin" ||
    user?.active_actor === "coach" ||
    user?.active_actor === "employee";

  const getLabel = (id: string, defaultLabel: string) => {
    if (id === "beranda") return t("dock_home");
    if (id === "jadwal") return t("dock_schedule");
    if (id === "notifikasi") return t("dock_notification");
    if (id === "akun") return t("dock_profile");
    if (id === "kelas") return t("dock_kelas");
    return defaultLabel;
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pointer-events-none">
      <div className="flex w-full max-w-md pointer-events-auto items-center justify-around rounded-t-2xl border-t border-slate-100 bg-white/95 px-4 py-2 pb-[calc(0.5rem+var(--safe-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md">
        {tabs.map((tab, index) => {
          const Icon = tab.icon;
          const isActive = isDockTabActive(tab, pathname);
          const isTeacherCenter = isStaffOrCoachRole && index === 2;
          const isStudentCenter = role === "student" && index === 2;

          return (
            <React.Fragment key={tab.id}>
              {isTeacherCenter && (
                <div className="relative -top-6 px-1">
                  <button
                    onClick={() => router.push("/pelatih/absen-masuk")}
                    className="w-14 h-14 bg-gradient-to-tr from-sky-600 to-blue-500 rounded-full flex items-center justify-center text-white shadow-[0_8px_20px_rgba(2,132,199,0.4)] border-4 border-white active:scale-95 transition-transform cursor-pointer"
                  >
                    <ScanFace className="w-6 h-6" />
                  </button>
                </div>
              )}
              {isStudentCenter && (
                <div className="relative -top-6 px-1">
                  <button
                    onClick={() => router.push("/siswa/scan-qr")}
                    className="w-14 h-14 bg-gradient-to-tr from-sky-600 to-blue-500 rounded-full flex items-center justify-center text-white shadow-[0_8px_20px_rgba(2,132,199,0.4)] border-4 border-white active:scale-95 transition-transform cursor-pointer"
                    title="Scan QR Code"
                  >
                    <QrCode className="w-6 h-6" />
                  </button>
                </div>
              )}
            <button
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
                {tab.hasBadge && unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 bg-sky-500 rounded-full ring-2 ring-white text-[9px] font-bold text-white flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[11px] mt-1 font-medium tracking-tight ${
                  isActive ? "text-sky-500 font-semibold" : "text-slate-400"
                }`}
              >
                {getLabel(tab.id, tab.label)}
              </span>
            </button>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
