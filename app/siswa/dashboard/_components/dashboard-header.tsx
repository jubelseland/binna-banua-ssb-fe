"use client";

import type { ReactNode } from "react";
import Image from "next/image";

interface DashboardHeaderProps {
  ssbName: string;
  ssbImage: string;
  userName: string;
  avatarSrc: string;
  onOpenPremium: () => void;
  onOpenProfile: () => void;
  children: ReactNode;
}

export function DashboardHeader({
  ssbName,
  ssbImage,
  userName,
  avatarSrc,
  onOpenPremium,
  onOpenProfile,
  children,
}: DashboardHeaderProps) {
  return (
    <div className="relative bg-[#0D47A1] pt-10 px-5 pb-20 text-white overflow-hidden rounded-b-[28px] shadow-sm">
      {/* Dekorasi background halus */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute -left-8 top-1/2 w-40 h-40 bg-white/5 rounded-full blur-xl pointer-events-none" />

      {/* Top Header Row */}
      <div className="flex items-center justify-between z-10 relative mb-6 gap-2">
        {/* Logo & SSB Name */}
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-emerald-400 to-yellow-400 p-0.5 shadow-md flex items-center justify-center overflow-hidden flex-shrink-0">
            <Image
              fill
              unoptimized
              src={ssbImage}
              alt={`Logo ${ssbName}`}
              sizes="48px"
              className="w-full h-full object-cover rounded-full bg-white"
              onError={(event) => {
                if (event.currentTarget.src !== "/bb.png") event.currentTarget.src = "/bb.png";
              }}
            />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-xs sm:text-sm tracking-wide leading-tight drop-shadow truncate">
              {ssbName}
            </span>
            <span className="text-[9px] sm:text-[10px] text-sky-100 font-medium opacity-90 truncate">
              Portal pemain
            </span>
          </div>
        </div>

        {/* User Profile Right */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 flex-shrink-0">
          <div className="flex flex-col items-end">
            <span className="font-bold text-xs sm:text-sm leading-tight text-white drop-shadow">
              {userName}
            </span>
            <button
              type="button"
              onClick={onOpenPremium}
              className="mt-0.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center shadow-sm transition-all whitespace-nowrap"
            >
              <span>Utama &gt;</span>
            </button>
          </div>
          {/* Avatar */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full border-2 border-white shadow-md overflow-hidden bg-sky-200 flex items-center justify-center flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
            title="Buka Akun Profil"
            aria-label="Buka Akun Profil"
          >
            <Image
              fill
              unoptimized
              src={avatarSrc}
              alt="Avatar Profil"
              sizes="44px"
              className="w-full h-full object-cover"
              onError={(event) => {
                if (event.currentTarget.src !== "/agim.png") event.currentTarget.src = "/agim.png";
              }}
            />
          </button>
        </div>
      </div>

      {/* HOME BANNERS DARI API */}
      <div className="relative z-10 mt-2 w-full">
        {children}
      </div>
    </div>
  );
}
