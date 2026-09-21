"use client";

/* eslint-disable @next/next/no-img-element -- avatar URL from R2 must paint in iOS PWA */

import { useRef, useState, type ReactNode } from "react";
import { Bell, Camera, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { resolveAvatarUrl } from "@/lib/auth/config";
import { coachService } from "@/lib/api/coach/coach.service";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { formatProfileErrorMessage } from "@/app/pelatih/dashboard/akun/_utils/account-helpers";
import styles from "@/app/siswa/dashboard/_components/dashboard-header.module.css";

type DashboardHeaderProps = {
  isStaff: boolean;
  ssbName: string;
  ssbImage: string;
  displayName: string;
  avatarUrl?: string;
  unreadCount?: number;
  onOpenNotifications: () => void;
  onOpenProfile?: () => void;
  children?: ReactNode;
};

export function DashboardHeader({
  isStaff,
  ssbName,
  displayName,
  avatarUrl,
  unreadCount = 0,
  onOpenNotifications,
  onOpenProfile,
  children,
}: DashboardHeaderProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [localPhotoUrl, setLocalPhotoUrl] = useState<string | null>(null);
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const resolvedAvatar = localPhotoUrl || resolveAvatarUrl(avatarUrl);
  const canShowAvatar = Boolean(resolvedAvatar && brokenSrc !== resolvedAvatar);
  const openProfile =
    onOpenProfile || (() => router.push("/pelatih/dashboard/akun"));
  const cleanName =
    displayName
      ?.split("@")[0]
      .replace(/^(Coach|Staff|Pelatih|Admin)\s+/i, "")
      .trim() ||
    displayName ||
    "";
  const initial = cleanName.charAt(0).toUpperCase() || (isStaff ? "S" : "C");
  const roleLabel = isStaff ? "Official" : "Pelatih";

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    // 1. Validasi tipe file
    if (!file.type.startsWith("image/")) {
      toast.error("Format File Tidak Didukung", {
        description: "Harap pilih file gambar dengan format JPG, JPEG, PNG, atau WEBP.",
        duration: 3500,
      });
      return;
    }

    // 2. Validasi ukuran file (maksimal 5 MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran Foto Terlalu Besar", {
        description: "Ukuran file foto melebihi batas 5 MB. Silakan pilih foto dengan ukuran lebih kecil.",
        duration: 4000,
      });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setLocalPhotoUrl(previewUrl);
    setIsUploadingPhoto(true);
    const toastId = toast.loading("Mengunggah foto profil baru...");

    try {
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

      toast.success("Foto Profil Berhasil Diperbarui!", {
        id: toastId,
        description: "Foto profil baru Anda telah aktif di dashboard.",
        duration: 3500,
      });
    } catch (err: unknown) {
      setLocalPhotoUrl(null);
      const friendlyError = formatProfileErrorMessage(
        err,
        "Foto belum berhasil diperbarui. Silakan pilih foto lain atau coba sesaat lagi."
      );
      toast.error("Gagal Memperbarui Foto", {
        id: toastId,
        description: friendlyError,
        duration: 4500,
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  return (
    <div className="relative bg-[#0D47A1] px-5 pb-20 pt-[calc(var(--safe-top)+0.75rem)] text-white overflow-hidden rounded-b-[28px] shadow-sm">
      <div className={styles.backgroundMotion} aria-hidden="true">
        <span className={`${styles.ambientOrb} ${styles.ambientOrbOne}`} />
        <span className={`${styles.ambientOrb} ${styles.ambientOrbTwo}`} />
        <span className={styles.ambientSheen} />
      </div>
      <div className={styles.statusFrost} aria-hidden="true" />

      <div className="relative z-10 mb-6 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center space-x-2 sm:space-x-3">
          <div className="relative shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoSelect}
            />
            <button
              type="button"
              onClick={openProfile}
              className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-white bg-sky-200 shadow-md touch-manipulation transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D47A1] active:scale-95 sm:h-12 sm:w-12"
              title="Buka Akun Profil"
              aria-label="Buka Akun Profil"
            >
              {canShowAvatar ? (
                <img
                  src={resolvedAvatar}
                  alt={isStaff ? "Avatar Official" : "Avatar Pelatih"}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={() => setBrokenSrc(resolvedAvatar)}
                />
              ) : (
                <span className="select-none text-xs font-black text-[#0D47A1] sm:text-sm">
                  {initial}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingPhoto}
              className="absolute -bottom-1 -right-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-sky-500 text-white shadow-md transition-transform hover:bg-sky-400 active:scale-90 disabled:opacity-60"
              title="Ubah Foto Profil"
              aria-label="Ubah Foto Profil"
            >
              {isUploadingPhoto ? (
                <Loader2 className="h-2.5 w-2.5 animate-spin" />
              ) : (
                <Camera className="h-2.5 w-2.5" />
              )}
            </button>
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-xs font-bold leading-tight tracking-wide drop-shadow sm:text-sm">
              {ssbName}
            </span>
            <span className="truncate text-[9px] font-medium text-sky-100 opacity-90 sm:text-[10px]">
              {isStaff ? "Portal official" : "Portal pelatih"}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center space-x-2 sm:space-x-2.5">
          <div className="flex flex-col items-end">
            <span className="max-w-28 truncate text-xs font-bold leading-tight text-white drop-shadow sm:max-w-36 sm:text-sm">
              {cleanName}
            </span>
            <span className="mt-0.5 inline-flex items-center rounded-full bg-orange-500 px-2 py-0.5 text-[9px] font-bold text-white shadow-sm sm:text-[10px]">
              {roleLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white shadow-xs transition-all hover:bg-white/20 active:scale-95 sm:h-11 sm:w-11"
            aria-label="Notifikasi"
          >
            <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
            {unreadCount > 0 ? (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-[#0D47A1] bg-red-500 px-1 text-[8px] font-black text-white shadow-xs">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {children ? (
        <div className="relative z-10 mt-2 w-full">{children}</div>
      ) : null}
    </div>
  );
}
