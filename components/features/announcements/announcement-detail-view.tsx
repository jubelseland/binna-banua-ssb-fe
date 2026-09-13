"use client";

import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Megaphone,
  RefreshCw,
  Share2,
  Users,
} from "lucide-react";
import { AnnouncementRichText } from "@/components/features/announcements/announcement-rich-text";
import { AnnouncementShareSheet } from "@/components/features/announcements/announcement-share-sheet";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useAnnouncementDetail } from "@/lib/api/home/use-home";
import {
  formatAnnouncementDate,
  getAnnouncementAudienceLabel,
  getAnnouncementContent,
  getAnnouncementTitle,
  isAnnouncementVisibleForActor,
} from "@/lib/api/home/home.catalog";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useTranslation } from "@/store/i18n-store";

interface AnnouncementDetailViewProps {
  announcementId?: string;
}

function DetailLoading() {
  return (
    <div className="min-h-screen bg-[#edf1f5]">
      <div className="h-[330px] animate-pulse bg-[#092c4d]" />
      <div className="relative z-10 mx-4 -mt-12 h-72 animate-pulse rounded-[24px] bg-white" />
    </div>
  );
}

function DetailUnavailable({ onBack, onRetry, canRetry }: {
  onBack: () => void;
  onRetry: () => void;
  canRetry: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#edf1f5] px-6 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#092c4d] text-[#f26b3f] shadow-lg shadow-[#092c4d]/15">
        <Megaphone className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-base font-extrabold tracking-tight text-[#092c4d]">Pengumuman tidak tersedia</p>
      <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-500">
        Konten ini mungkin sudah berakhir atau belum ditujukan untuk akunmu.
      </p>
      <div className="mt-6 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#092c4d] shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Kembali
        </button>
        {canRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f26b3f] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#f26b3f]/20 transition hover:bg-[#dc5930] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f] focus-visible:ring-offset-2"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Coba lagi
          </button>
        )}
      </div>
    </div>
  );
}

export function AnnouncementDetailView({ announcementId }: AnnouncementDetailViewProps) {
  const { goBack } = useSectionBack();
  const { t, lang } = useTranslation();
  const actor = usePwaUserStore((state) => state.user?.active_actor || state.user?.role);
  const [shareOpen, setShareOpen] = useState(false);
  const { data: announcement, isLoading, isError, refetch } = useAnnouncementDetail(announcementId);

  if (isLoading) return <DetailLoading />;

  if (
    isError ||
    !announcement ||
    !isAnnouncementVisibleForActor(announcement, actor)
  ) {
    return (
      <DetailUnavailable
        onBack={goBack}
        onRetry={() => void refetch()}
        canRetry={isError}
      />
    );
  }

  const title = getAnnouncementTitle(announcement, lang);
  const content = getAnnouncementContent(announcement, lang);
  const audience = getAnnouncementAudienceLabel(announcement, lang);

  return (
    <div className="min-h-screen overflow-hidden bg-[#edf1f5] pb-28 text-[#092c4d]">
      <section className="relative overflow-hidden bg-[#092c4d] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(135deg, rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(45deg, rgba(255,255,255,.05) 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />
        <div className="pointer-events-none absolute -right-28 -top-32 h-72 w-72 rounded-full border-[28px] border-[#f26b3f]/15" />

        <header className="relative z-10 flex items-center justify-between px-5 pb-2 pt-7">
          <button
            type="button"
            onClick={goBack}
            aria-label="Kembali"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="text-center">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.28em] text-white/90">SSB Bulletin</p>
            <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/45">Official update</p>
          </div>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label={t("announcement_share")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f26b3f]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="relative z-10 mx-auto max-w-lg px-5 pb-24 pt-14">
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#ffb08e]">
            <span className="h-5 w-1 rounded-full bg-[#f26b3f]" aria-hidden="true" />
            <span>{t("dash_announcement")}</span>
          </div>
          <h1 className="mt-5 max-w-[17ch] text-[clamp(2rem,8.8vw,3.5rem)] font-black leading-[0.98] tracking-[-0.055em] text-white">
            {title}
          </h1>

          <div className="mt-9 grid grid-cols-2 divide-x divide-white/15 border-t border-white/15 pt-4">
            <div className="flex items-center gap-2 pr-3">
              <CalendarDays className="h-4 w-4 text-[#ffb08e]" aria-hidden="true" />
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/45">{t("announcement_published")}</p>
                <p className="mt-0.5 text-[11px] font-bold text-white/90">
                  {formatAnnouncementDate(announcement.published_at, lang)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pl-3">
              <Users className="h-4 w-4 text-[#ffb08e]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-white/45">Audience</p>
                <p className="mt-0.5 truncate text-[11px] font-bold text-white/90">{audience}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="relative z-10 mx-auto -mt-12 max-w-lg px-4">
        {announcement.attachment_path && (
          <figure className="mb-4 overflow-hidden rounded-[22px] border border-white/70 bg-white shadow-[0_18px_40px_rgba(9,44,77,0.15)]">
            <img
              src={announcement.attachment_path}
              alt={`${title} — lampiran`}
              className="max-h-[30rem] w-full object-cover"
            />
          </figure>
        )}

        <article className="border border-slate-200/80 bg-white px-6 py-7 shadow-[0_18px_40px_rgba(9,44,77,0.08)] sm:px-8 sm:py-9">
          <div className="mb-7 flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#fff0ea] text-[#f26b3f]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[9px] font-extrabold uppercase tracking-[0.22em] text-slate-400">Notice</span>
          </div>
          <AnnouncementRichText content={content || "Tidak ada isi pengumuman."} />
        </article>

        <footer className="flex items-center justify-between px-1 pb-6 pt-5 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
          <span>Binna Banua</span>
          <span>Official channel</span>
        </footer>
      </main>

      <MobileDock />

      <AnnouncementShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={title}
      />
    </div>
  );
}
