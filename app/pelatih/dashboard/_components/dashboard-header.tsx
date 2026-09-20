"use client";

import React, { useState, useEffect, useRef } from "react";
import { Bell, BookOpen, Camera, Loader2, User } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { coachService } from "@/lib/api/coach/coach.service";
import { usePwaUserStore } from "@/store/pwa-user-store";
import type { DashboardProfile } from "../_utils/types";

type DashboardHeaderProps = {
  isStaff: boolean;
  displayName: string;
  profile?: DashboardProfile;
  avatarUrl?: string;
  coachAgeGroups: string;
  coachTeamBadges: string[];
  unreadCount?: number;
  onOpenNotifications: () => void;
  onOpenProfile?: () => void;
};

export function DashboardHeader({
  isStaff,
  displayName,
  profile,
  avatarUrl,
  coachAgeGroups,
  coachTeamBadges,
  unreadCount = 0,
  onOpenNotifications,
  onOpenProfile,
}: DashboardHeaderProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();

  const [hasImgError, setHasImgError] = useState(false);
  const [localPhotoUrl, setLocalPhotoUrl] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const resolvedAvatar = localPhotoUrl || resolveAvatarUrl(avatarUrl);
  const canShowAvatar = Boolean(resolvedAvatar && !hasImgError);

  useEffect(() => {
    setHasImgError(false);
  }, [avatarUrl, localPhotoUrl]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 5 MB");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setLocalPhotoUrl(previewUrl);
    setIsUploadingPhoto(true);
    const toastId = toast.loading("Mengunggah foto profil...");

    try {
      // POST langsung ke api/v1/pwa/coach/me/photo
      const res = await coachService.uploadPhoto(file);
      const uploadedUrl =
        res?.data?.photo_url ||
        res?.data?.photo_path ||
        res?.data?.avatar_url ||
        res?.data?.url ||
        res?.photo_url ||
        res?.photo_path ||
        res?.avatar_url ||
        res?.url;

      if (uploadedUrl) {
        const store = usePwaUserStore.getState();
        if (store.user) {
          store.updateUser({
            avatar_url: uploadedUrl,
            profiles: {
              ...store.user.profiles,
              coach: {
                ...(store.user.profiles?.coach || {}),
                photo_url: uploadedUrl,
                photo_path: uploadedUrl,
              },
            },
          });
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["coach", "me"] });
      await queryClient.invalidateQueries({ queryKey: ["employee", "me"] });
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });

      toast.success("Foto profil berhasil diperbarui!", { id: toastId, duration: 3500 });
    } catch (err: any) {
      console.error("Gagal mengunggah foto profil coach:", err);
      setLocalPhotoUrl(null);
      toast.error(err?.message || "Gagal mengunggah foto profil ke server.", { id: toastId, duration: 4000 });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Clean initial from name
  const cleanName =
    (displayName || "")
      .replace(/^(Coach|Staff|Pelatih|Admin)\s+/i, "")
      .trim() || displayName || "";
  const initial = cleanName.charAt(0).toUpperCase() || (isStaff ? "S" : "C");

  const heading = isStaff
    ? displayName.toLowerCase().startsWith("staff")
      ? displayName
      : `Staff ${displayName}`
    : displayName.toLowerCase().startsWith("coach")
    ? displayName
    : `Coach ${displayName}`;

  const roleTitle = isStaff
    ? "Bidang Operasional"
    : coachTeamBadges.length > 0
    ? "Tim & Kelas Binaan"
    : coachAgeGroups && coachAgeGroups !== "-"
    ? "Kelompok Usia"
    : t("coach_dash_spec");

  const badges = isStaff
    ? [profile?.position || profile?.role || "Staf Operasional"].filter(Boolean)
    : coachTeamBadges.length > 0
    ? coachTeamBadges
    : [
        profile?.license || profile?.lisensi,
        profile?.specialization || profile?.spesialisasi,
        coachAgeGroups !== "-" ? coachAgeGroups : null,
      ].filter(Boolean) as string[];

  return (
    <div className="relative bg-[#1546a0] rounded-b-[36px] px-6 pt-[calc(var(--safe-top)+2.25rem)] pb-11 overflow-hidden shadow-lg border-b border-blue-900/40">
      <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute top-16 -left-12 w-44 h-44 bg-blue-400/15 rounded-full blur-xl pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="relative w-14 h-14 rounded-full border-2 border-white/80 p-0.5 shadow-md flex-shrink-0 bg-white/10">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoSelect}
            />
            <button
              type="button"
              onClick={onOpenProfile || (() => router.push("/pelatih/dashboard/akun"))}
              className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-blue-700/60 text-white font-black text-lg select-none shadow-inner cursor-pointer"
              title="Buka Akun Profil"
              aria-label="Buka Akun Profil"
            >
              {canShowAvatar ? (
                <Image
                  fill
                  unoptimized
                  src={resolvedAvatar}
                  alt={isStaff ? "Avatar Admin" : "Avatar Pelatih"}
                  sizes="56px"
                  className="object-cover rounded-full"
                  onError={() => setHasImgError(true)}
                />
              ) : (
                <span className="drop-shadow-xs">{initial}</span>
              )}
            </button>

            {/* Tombol Kamera Cepat untuk Ganti Foto Langsung di Dashboard */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-sky-500 hover:bg-sky-400 active:scale-90 border-2 border-white flex items-center justify-center text-white shadow-md cursor-pointer transition-transform disabled:opacity-60"
              title="Ubah Foto Profil"
              aria-label="Ubah Foto Profil"
            >
              {isUploadingPhoto ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Camera className="w-3 h-3" />
              )}
            </button>
          </div>
          <div
            className="min-w-0 flex-1 cursor-pointer"
            onClick={onOpenProfile || (() => router.push("/pelatih/dashboard/akun"))}
          >
            <p className="text-blue-100 text-xs font-medium mb-0.5">{t("coach_dash_morning")}</p>
            <h1 className="text-white text-lg sm:text-xl font-extrabold tracking-tight truncate drop-shadow-xs">
              {heading}
            </h1>
          </div>
        </div>

        <div className="relative flex-shrink-0 ml-2">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center border border-white/20 text-white transition-all cursor-pointer shadow-xs"
            aria-label="Notifikasi"
          >
            <Bell className="w-5 h-5" />
          </button>
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-red-500 rounded-full border-2 border-[#1546a0] flex items-center justify-center text-[8px] font-black text-white shadow-xs">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-5 relative z-10">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col shadow-inner">
          <div className="flex items-center text-blue-100 text-xs font-medium space-x-2 mb-2">
            <BookOpen className="w-4 h-4 text-blue-200" />
            <span>{roleTitle}</span>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            {badges.map((badge, index) => (
              <span
                key={`${badge}-${index}`}
                className="bg-blue-600/70 px-3.5 py-1 rounded-full text-xs font-bold text-white border border-blue-400/40 shadow-xs"
              >
                {badge}
              </span>
            ))}
          </div>
          <div className="flex justify-between items-center pt-2.5 border-t border-white/15">
            <span className="text-[10px] text-blue-200 uppercase font-bold tracking-wider">
              {isStaff ? "AKSES STAFF" : t("coach_dash_headcoach") || "PELATIH TIM"}
            </span>
            <span className="text-white font-black text-sm tracking-tight">{coachAgeGroups}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
