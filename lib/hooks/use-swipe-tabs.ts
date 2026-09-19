"use client";

import { useCallback, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, PointerEvent } from "react";

type SwipeStart = {
  pointerId: number;
  x: number;
  y: number;
  host: HTMLElement;
  axis?: "horizontal" | "vertical";
  captured?: boolean;
};

export interface UseSwipeTabsOptions<T extends string> {
  value: T;
  values: readonly T[];
  onValueChange: (value: T) => void;
  threshold?: number;
}

export interface SwipeTabsHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  onLostPointerCapture: (event: PointerEvent<HTMLElement>) => void;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
}

export interface SwipeTabsState {
  swipeOffsetX: number;
  isSwiping: boolean;
}

const DEFAULT_THRESHOLD = 56;
const ALLOW_SWIPE_SELECTOR = "[data-allow-tab-swipe]";
const NON_SWIPEABLE_SELECTOR = [
  "button",
  "a",
  "input",
  "textarea",
  "select",
  "[role=button]",
  "[contenteditable=true]",
  "[data-no-tab-swipe]",
].join(", ");

export function useSwipeTabs<T extends string>({
  value,
  values,
  onValueChange,
  threshold = DEFAULT_THRESHOLD,
}: UseSwipeTabsOptions<T>): SwipeTabsHandlers & SwipeTabsState {
  const startRef = useRef<SwipeStart | null>(null);
  const suppressClickRef = useRef(false);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const canStartSwipe = useCallback((event: PointerEvent<HTMLElement>) => {
    if (
      !event.isPrimary
      || event.button !== 0
    ) {
      return false;
    }

    const target = event.target;
    if (!(target instanceof Element)) return true;
    if (target.closest("[data-no-tab-swipe]")) return false;
    if (target.closest(ALLOW_SWIPE_SELECTOR)) return true;
    return !target.closest(NON_SWIPEABLE_SELECTOR);
  }, []);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    setSwipeOffsetX(0);
    setIsSwiping(false);
    startRef.current = null;
    if (!canStartSwipe(event)) return;

    startRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      host: event.currentTarget,
    };
  }, [canStartSwipe]);

  const onPointerMove = useCallback((event: PointerEvent<HTMLElement>) => {
    const start = startRef.current;
    if (
      !start
      || !event.isPrimary
      || event.pointerId !== start.pointerId
    ) {
      return;
    }

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;

    if (!start.axis) {
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 8) return;
      start.axis = Math.abs(deltaX) > Math.abs(deltaY) ? "horizontal" : "vertical";
    }

    if (start.axis !== "horizontal") return;

    if (!start.captured) {
      start.captured = true;
      try {
        start.host.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture can fail if the pointer is released during the gesture.
      }
    }

    const currentIndex = values.indexOf(value);
    if (currentIndex === -1) return;

    const hasAdjacentTab = deltaX < 0
      ? currentIndex < values.length - 1
      : currentIndex > 0;
    const nextOffset = hasAdjacentTab ? deltaX : deltaX * 0.24;

    setSwipeOffsetX(nextOffset);
    setIsSwiping(true);
  }, [value, values]);

  const onPointerUp = useCallback((event: PointerEvent<HTMLElement>) => {
    const start = startRef.current;
    startRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (
      !start
      || !event.isPrimary
      || event.pointerId !== start.pointerId
    ) {
      return;
    }

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    const isHorizontalSwipe = Math.abs(deltaX) >= threshold && Math.abs(deltaX) > Math.abs(deltaY);
    if (start.captured || isHorizontalSwipe) {
      suppressClickRef.current = true;
    }

    setSwipeOffsetX(0);
    setIsSwiping(false);

    if (!isHorizontalSwipe) return;

    const currentIndex = values.indexOf(value);
    if (currentIndex === -1) return;

    const nextIndex = currentIndex + (deltaX < 0 ? 1 : -1);
    const nextValue = values[nextIndex];
    if (nextValue !== undefined) onValueChange(nextValue);
  }, [onValueChange, threshold, value, values]);

  const onPointerCancel = useCallback((event: PointerEvent<HTMLElement>) => {
    if (startRef.current?.pointerId === event.pointerId) {
      startRef.current = null;
      setSwipeOffsetX(0);
      setIsSwiping(false);
    }
  }, []);

  const onLostPointerCapture = useCallback((event: PointerEvent<HTMLElement>) => {
    if (startRef.current?.pointerId === event.pointerId) {
      startRef.current = null;
      setSwipeOffsetX(0);
      setIsSwiping(false);
    }
  }, []);

  const onClickCapture = useCallback((event: MouseEvent<HTMLElement>) => {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  }, []);

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onLostPointerCapture,
    onClickCapture,
    swipeOffsetX,
    isSwiping,
  };
}

export function getSwipeTrackStyle(
  activeIndex: number,
  count: number,
  offsetX: number,
  isSwiping: boolean,
): CSSProperties {
  const gap = count > 1 ? 4 : 0;

  return {
    display: "flex",
    gap,
    transform: `translate3d(calc(-${activeIndex} * (100% + ${gap}px) + ${offsetX}px), 0, 0)`,
    transition: isSwiping ? "none" : "transform 260ms cubic-bezier(0.2, 0, 0, 1)",
    willChange: isSwiping ? "transform" : "auto",
  };
}

export function getSwipePanelWidth(_count = 1) {
  return "100%";
}
