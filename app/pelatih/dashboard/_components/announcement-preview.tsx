"use client";

import { useMemo } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  formatAnnouncementDate,
  getAnnouncementAudienceLabel,
  getAnnouncementContent,
  getAnnouncementTitle,
} from "@/lib/api/home/home.catalog";
import { useAnnouncementCarousel } from "@/lib/api/home/use-announcement-carousel";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";

interface AnnouncementPreviewProps {
  onOpen?: (announcementId: string) => void;
}

export function AnnouncementPreview({ onOpen }: AnnouncementPreviewProps) {
  const { t, lang } = useTranslation();
  const actor = usePwaUserStore(
    (state) => state.user?.active_actor || state.user?.role,
  );
  const {
    announcements,
    activeAnnouncement,
    activeIndex,
    isLoading,
    isError,
    refetch,
    setActiveIndex,
    handlePointerDown,
    handlePointerUp,
    handlePointerCancel,
    consumeSwipe,
  } = useAnnouncementCarousel({ actor });
  const latest = activeAnnouncement;
  const excerpt = useMemo(
    () =>
      latest
        ? getAnnouncementContent(latest, lang)
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
        : "",
    [lang, latest],
  );

  return (
    <section>
      <div className="mb-3 flex items-end justify-between px-1">
        <div>
          <p className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-[#f26b3f]">
            SSB Bulletin
          </p>
          <h2 className="mt-1 text-base font-extrabold tracking-tight text-slate-800">
            {t("coach_dash_announcement")}
          </h2>
        </div>
        <Megaphone className="h-5 w-5 text-slate-300" aria-hidden="true" />
      </div>

      {isLoading ? (
        <div
          className="h-36 animate-pulse rounded-2xl bg-white ring-1 ring-slate-100"
          aria-label="Memuat pengumuman"
        />
      ) : isError ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-7 text-center">
          <p className="text-xs font-semibold text-slate-500">
            Pengumuman belum dapat dimuat
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#e45d36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : latest ? (
        <>
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onClick={() => {
              if (consumeSwipe()) return;
              onOpen?.(latest.id);
            }}
            className="group relative w-full touch-pan-y overflow-hidden border-l-4 border-[#f26b3f] bg-white p-5 text-left shadow-[0_10px_28px_rgba(9,44,77,0.07)] ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(9,44,77,0.11)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
            aria-label={`Buka pengumuman ${getAnnouncementTitle(latest, lang)}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#f26b3f]">
                    <Megaphone className="h-3 w-3" aria-hidden="true" />
                    {t("dash_announcement")}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-500">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    {getAnnouncementAudienceLabel(latest, lang)}
                  </span>
                </div>
                <h3 className="mt-3 line-clamp-2 text-sm font-extrabold leading-snug tracking-tight text-slate-800 group-hover:text-[#e45d36]">
                  {getAnnouncementTitle(latest, lang)}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {excerpt || "Buka detail untuk membaca pengumuman lengkap."}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatAnnouncementDate(latest.published_at, lang)}
                </span>
              </div>
              <ArrowUpRight
                className="h-5 w-5 shrink-0 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#f26b3f]"
                aria-hidden="true"
              />
            </div>
          </button>

          {announcements.length > 1 && (
            <div className="mt-3 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (activeIndex - 1 + announcements.length) % announcements.length,
                  )
                }
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200 transition hover:text-[#f26b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
                aria-label="Pengumuman sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-1.5" aria-label="Navigasi pengumuman">
                {announcements.map((announcement, index) => (
                  <button
                    key={announcement.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f] ${
                      index === activeIndex
                        ? "w-5 bg-[#f26b3f]"
                        : "w-1.5 bg-slate-300"
                    }`}
                    aria-label={`Tampilkan pengumuman ${index + 1}`}
                    aria-current={index === activeIndex ? "true" : undefined}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((activeIndex + 1) % announcements.length)
                }
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200 transition hover:text-[#f26b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
                aria-label="Pengumuman berikutnya"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-7 text-center">
          <Megaphone
            className="mx-auto mb-2 h-5 w-5 text-slate-300"
            aria-hidden="true"
          />
          <p className="text-xs font-semibold text-slate-500">
            Belum ada pengumuman
          </p>
        </div>
      )}
    </section>
  );
}
