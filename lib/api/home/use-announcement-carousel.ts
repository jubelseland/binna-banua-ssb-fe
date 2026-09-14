"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { getVisibleAnnouncements } from "./home.catalog";
import { useAnnouncements } from "./use-home";
import type { AnnouncementListParams } from "./home.schemas";
import { useHomeUiStore } from "@/store/home-ui-store";

interface UseAnnouncementCarouselOptions {
  actor?: string | null;
  params?: AnnouncementListParams;
}

export function useAnnouncementCarousel({
  actor,
  params = { per_page: 15 },
}: UseAnnouncementCarouselOptions = {}) {
  const query = useAnnouncements(params);
  const [now, setNow] = useState(() => Date.now());
  const responseAnnouncements = query.data?.data;
  const announcements = useMemo(
    () => getVisibleAnnouncements(responseAnnouncements ?? [], actor, now),
    [actor, now, responseAnnouncements],
  );
  const activeAnnouncementIndex = useHomeUiStore(
    (state) => state.activeAnnouncementIndex,
  );
  const setActiveAnnouncementIndex = useHomeUiStore(
    (state) => state.setActiveAnnouncementIndex,
  );
  const nextAnnouncement = useHomeUiStore((state) => state.nextAnnouncement);
  const previousAnnouncement = useHomeUiStore(
    (state) => state.previousAnnouncement,
  );
  const resetAnnouncement = useHomeUiStore((state) => state.resetAnnouncement);
  const pointerStartX = useRef<number | null>(null);
  const swiped = useRef(false);

  const safeIndex = announcements.length
    ? Math.min(activeAnnouncementIndex, announcements.length - 1)
    : 0;
  const activeAnnouncement = announcements[safeIndex];
  const announcementSignature = useMemo(
    () => announcements.map((announcement) => announcement.id).join("|"),
    [announcements],
  );

  useEffect(() => {
    const boundaries = (responseAnnouncements ?? [])
      .flatMap((announcement) => [announcement.published_at, announcement.expires_at])
      .map((value) => (value ? Date.parse(value) : Number.NaN))
      .filter((value) => Number.isFinite(value) && value > Date.now());

    if (boundaries.length === 0) return;

    const nextBoundary = Math.min(...boundaries);
    const timeout = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(1000, nextBoundary - Date.now()),
    );
    return () => window.clearTimeout(timeout);
  }, [responseAnnouncements]);

  useEffect(() => {
    resetAnnouncement();
  }, [announcementSignature, resetAnnouncement]);

  useEffect(() => {
    if (announcements.length < 2 || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(
      () => nextAnnouncement(announcements.length),
      5000,
    );
    return () => window.clearInterval(interval);
  }, [announcements.length, nextAnnouncement]);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      pointerStartX.current = event.clientX;
      swiped.current = false;
    },
    [],
  );

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (pointerStartX.current === null) return;

      const delta = event.clientX - pointerStartX.current;
      pointerStartX.current = null;

      if (announcements.length < 2 || Math.abs(delta) < 40) return;

      swiped.current = true;
      if (delta < 0) {
        nextAnnouncement(announcements.length);
      } else {
        previousAnnouncement(announcements.length);
      }
    },
    [announcements.length, nextAnnouncement, previousAnnouncement],
  );

  const handlePointerCancel = useCallback(() => {
    pointerStartX.current = null;
  }, []);

  const consumeSwipe = useCallback(() => {
    const wasSwiped = swiped.current;
    swiped.current = false;
    return wasSwiped;
  }, []);

  return {
    ...query,
    announcements,
    activeAnnouncement,
    activeIndex: safeIndex,
    setActiveIndex: setActiveAnnouncementIndex,
    next: () => nextAnnouncement(announcements.length),
    previous: () => previousAnnouncement(announcements.length),
    handlePointerDown,
    handlePointerUp,
    handlePointerCancel,
    consumeSwipe,
  };
}
