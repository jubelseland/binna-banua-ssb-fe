"use client";

import { useMemo } from "react";
import { ArrowLeft, ImageOff, RefreshCw } from "lucide-react";
import { useHomeBannerDetail } from "@/lib/api/home/use-home";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { stripHtml } from "@/lib/api/home/home.catalog";
import { useSectionBack } from "@/lib/nav/use-section-back";

interface HomeBannerDetailViewProps {
  bannerId?: string;
}

export function HomeBannerDetailView({ bannerId }: HomeBannerDetailViewProps) {
  const { goBack } = useSectionBack();
  const { data: banner, isLoading, isError, refetch } = useHomeBannerDetail(bannerId);
  const description = useMemo(() => stripHtml(banner?.description || ""), [banner?.description]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#edf1f5]">
        <div className="h-[420px] animate-pulse bg-[#092c4d]" />
        <div className="relative z-10 mx-4 -mt-10 h-52 animate-pulse bg-white" />
      </div>
    );
  }

  if (isError || !banner) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#edf1f5] px-6 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#092c4d] text-[#f26b3f]">
          <ImageOff className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-base font-extrabold tracking-tight text-[#092c4d]">Banner tidak tersedia</p>
        <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
          Banner ini mungkin sudah tidak aktif atau belum bisa diakses.
        </p>
        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#092c4d] shadow-sm ring-1 ring-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali
          </button>
          {isError && (
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#f26b3f] px-4 py-2.5 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f] focus-visible:ring-offset-2"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Coba lagi
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#edf1f5] pb-28 text-[#092c4d]">
      <section className="relative min-h-[420px] overflow-hidden bg-[#092c4d] text-white">
        {banner.image_path ? (
          <img
            src={banner.image_path}
            alt={description || "Banner SSB Binna Banua"}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 bg-[#0c4265]"
            style={{
              backgroundImage:
                "linear-gradient(135deg, rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(45deg, rgba(242,107,63,.16) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#031a2d]/75 via-[#092c4d]/10 to-[#092c4d]" />

        <header className="relative z-10 flex items-center justify-between px-5 pb-2 pt-7">
          <button
            type="button"
            onClick={goBack}
            aria-label="Kembali"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#092c4d]/35 text-white backdrop-blur transition hover:bg-[#092c4d]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.28em] text-white/90">Home banner</p>
          <span className="h-10 w-10" aria-hidden="true" />
        </header>

        <div className="relative z-10 mx-auto flex min-h-[340px] max-w-lg flex-col justify-end px-5 pb-10">
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#ffb08e]">
            <span className="h-5 w-1 rounded-full bg-[#f26b3f]" aria-hidden="true" />
            <span>SSB Binna Banua</span>
          </div>
          <h1 className="mt-4 max-w-[18ch] text-3xl font-black leading-[0.98] tracking-[-0.05em] text-white sm:text-4xl">
            Informasi utama SSB
          </h1>
        </div>
      </section>

      <main className="relative z-10 mx-auto -mt-1 max-w-lg px-5 pt-7">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
          <span>Featured update</span>
          <span>Sort {banner.sort_order + 1}</span>
        </div>
        {description && (
          <article className="pt-6">
            <p className="mb-4 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#f26b3f]">Tentang banner ini</p>
            <p className="text-base leading-relaxed text-slate-600">{description}</p>
          </article>
        )}
      </main>

      <MobileDock />
    </div>
  );
}
