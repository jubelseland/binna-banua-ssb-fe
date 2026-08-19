"use client";

import React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Award, Calendar } from "lucide-react";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { getHomeMenu, pathForMenuLabel } from "@/lib/nav/role-nav";

export default function ParentDashboardPage() {
  const router = useRouter();
  const params = useParams<{ domain?: string }>();
  const user = usePwaUserStore((state) => state.user);
  const domain = params.domain ?? "binna-banua";
  const menu = getHomeMenu("parent");

  const openMenu = (label: string) => {
    const path = pathForMenuLabel(domain, label);
    if (path) {
      toast.success(`Membuka ${label}...`, { duration: 1000 });
      router.push(path);
      return;
    }
    toast.info(`Menu ${label} belum tersedia.`);
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-white text-slate-800">
      <div className="relative bg-[#0F766E] pt-10 px-5 pb-20 text-white overflow-hidden rounded-b-[28px] shadow-sm">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-8 top-1/2 w-40 h-40 bg-white/5 rounded-full blur-xl pointer-events-none" />

        <div className="flex items-center justify-between z-10 relative mb-6 gap-2">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-emerald-400 to-yellow-400 p-0.5 shadow-md flex items-center justify-center overflow-hidden flex-shrink-0">
              <img src="/bb.png" alt="Logo SSB Binna Banua" className="w-full h-full object-cover rounded-full bg-white" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-xs sm:text-sm tracking-wide leading-tight drop-shadow truncate">
                SSB Binna Banua
              </span>
              <span className="text-[9px] sm:text-[10px] text-sky-100 font-medium opacity-90 truncate">
                Portal Orang Tua
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-2.5 flex-shrink-0">
            <div className="flex flex-col items-end">
              <span className="font-bold text-xs sm:text-sm leading-tight text-white drop-shadow">
                {user?.name ?? "Orang Tua"}
              </span>
              <span className="mt-0.5 bg-amber-400 text-slate-900 text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full">
                Orang Tua
              </span>
            </div>
            <button
              onClick={() => router.push(`/${domain}/dashboard/akun`)}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 border-white shadow-md overflow-hidden bg-sky-200 flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
            >
              <img src={user?.avatar ?? "/agim.png"} alt="Avatar" className="w-full h-full object-cover" />
            </button>
          </div>
        </div>

        <div className="relative z-10 w-full rounded-2xl overflow-hidden shadow-md border border-white/20 mt-2">
          <img
            src="/poster1.jpg"
            alt="Poster Turnamen Resmi"
            className="w-full h-auto block"
          />
        </div>
      </div>

      <div className="-mt-14 px-5 z-20 relative mb-6">
        <div className="w-full bg-white rounded-2xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-slate-100 flex items-center justify-between">
          <button type="button" onClick={() => openMenu("Absensi")} className="flex items-center space-x-3 flex-1 pl-1 text-left">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100">
              <Award className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-slate-400 leading-tight">Kehadiran anak</span>
              <span className="text-base font-black text-slate-800 tracking-tight leading-tight">95.0%</span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">Imanda · KU-17</span>
            </div>
          </button>
          <div className="h-10 w-px bg-slate-100 mx-2" />
          <button type="button" onClick={() => openMenu("SPP")} className="flex items-center space-x-3 flex-1 pr-1 text-left">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-slate-400 leading-tight">Tunggakan SPP</span>
              <span className="text-base font-black text-slate-800 tracking-tight leading-tight">Rp 350.000</span>
              <span className="text-[10px] text-amber-600 font-semibold mt-0.5">• 2 Tagihan Aktif</span>
            </div>
          </button>
        </div>
      </div>

      <div className="px-5 mb-8">
        <h3 className="text-base font-bold text-slate-800 mb-3.5">Pantau anak</h3>
        <div className="grid grid-cols-4 gap-y-6 gap-x-2 text-center">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => openMenu(item.label)}
                className="flex flex-col items-center group cursor-pointer"
              >
                <div className="w-13 h-13 sm:w-14 sm:h-14 bg-sky-50/90 hover:bg-sky-100/80 active:scale-95 transition-all duration-150 rounded-[20px] flex items-center justify-center shadow-[0_2px_8px_rgba(2,132,199,0.06)] border border-sky-100 mb-1.5">
                  <Icon className={`w-6 h-6 ${item.color} transition-transform duration-200 group-hover:scale-110`} />
                </div>
                <span className="text-[12px] font-semibold text-slate-700 leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
