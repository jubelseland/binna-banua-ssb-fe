"use client";

import { useEffect, useMemo, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageOff, RefreshCw } from "lucide-react";
import { useHomeBanners } from "@/lib/api/home/use-home";
import { stripHtml, getLocalizedText } from "@/lib/api/home/home.catalog";
import { useHomeUiStore } from "@/store/home-ui-store";
import type { HomeBanner } from "@/lib/api/home/home.schemas";

function BannerSkeleton() {
  return (
    <div
      className="aspect-[2.55/1] w-full animate-pulse rounded-2xl bg-white/15"
      aria-label="Memuat banner"
    />
  );
}

function sortBanners(banners: HomeBanner[]) {
  return banners
    .filter((banner) => banner.is_active)
    .slice()
    .sort((left, right) => left.sort_order - right.sort_order);
}

interface HomeBannerCarouselProps {
  detailBasePath?: "/siswa/banner" | "/pelatih/banner";
}

export function HomeBannerCarousel({ detailBasePath = "/siswa/banner" }: HomeBannerCarouselProps) {
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useHomeBanners();
  const activeBannerIndex = useHomeUiStore((state) => state.activeBannerIndex);
  const setActiveBannerIndex = useHomeUiStore((state) => state.setActiveBannerIndex);
  const nextBanner = useHomeUiStore((state) => state.nextBanner);
  const previousBanner = useHomeUiStore((state) => state.previousBanner);
  const resetBanner = useHomeUiStore((state) => state.resetBanner);
  const banners = useMemo(() => sortBanners(data ?? []), [data]);

  const safeIndex = banners.length
    ? Math.min(activeBannerIndex, banners.length - 1)
    : 0;
  const activeBanner = banners[safeIndex];

  useEffect(() => {
    resetBanner();
  }, [banners.length, resetBanner]);

  useEffect(() => {
    if (banners.length < 2 || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(() => nextBanner(banners.length), 5000);
    return () => window.clearInterval(interval);
  }, [banners.length, nextBanner]);

  if (isLoading) return <BannerSkeleton />;

  if (isError) {
    return (
      <div className="flex aspect-[2.55/1] w-full flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-950/15 px-5 text-center">
        <ImageOff className="mb-2 h-6 w-6 text-white/70" aria-hidden="true" />
        <p className="text-xs font-semibold text-white">Banner belum dapat dimuat</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          Coba lagi
        </button>
      </div>
    );
  }

  if (!activeBanner) {
    return (
      <div className="flex aspect-[2.55/1] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/25 bg-white/10 px-5 text-center">
        <ImageOff className="mb-2 h-6 w-6 text-white/70" aria-hidden="true" />
        <p className="text-xs font-semibold text-white">Belum ada banner aktif</p>
        <p className="mt-1 text-[10px] text-sky-100/80">Banner terbaru dari SSB akan tampil di sini.</p>
      </div>
    );
  }

  const description = stripHtml(getLocalizedText(activeBanner.description) || "");
  const openDetail = () => router.push(`${detailBasePath}/${activeBanner.id}`);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openDetail();
    }
  };

  return (
    <div className="relative">
      <div
        role="button"
        tabIndex={0}
        onClick={openDetail}
        onKeyDown={handleKeyDown}
        className="group relative aspect-[2.55/1] w-full cursor-pointer overflow-hidden rounded-2xl border border-white/20 bg-slate-900/20 shadow-md outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D47A1]"
        aria-label="Buka detail banner"
      >
        {activeBanner.image_path ? (
          <Image
            fill
            unoptimized
            src={activeBanner.image_path}
            alt={description || "Banner SSB Binna Banua"}
            sizes="(max-width: 640px) 100vw, 420px"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-sky-700 to-emerald-700 px-6 text-center text-sm font-semibold text-white">
            {description || "Informasi terbaru SSB Binna Banua"}
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/35 to-transparent" />
      </div>

      {banners.length > 1 && (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              previousBanner(banners.length);
            }}
            className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/35 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Banner sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              nextBanner(banners.length);
            }}
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/35 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Banner berikutnya"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-950/25 px-2 py-1 backdrop-blur">
            {banners.map((banner, index) => (
              <button
                key={banner.id}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveBannerIndex(index);
                }}
                className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  index === safeIndex ? "w-5 bg-white" : "w-1.5 bg-white/60"
                }`}
                aria-label={`Tampilkan banner ${index + 1}`}
                aria-current={index === safeIndex ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
