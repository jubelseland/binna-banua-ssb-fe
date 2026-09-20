"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_THRESHOLD = 72;
const MAX_PULL = 128;
const RESISTANCE = 0.42;
const SKIP_SELECTOR = [
  "input",
  "textarea",
  "select",
  "[role=dialog]",
  "[data-vaul-drawer]",
  "[contenteditable=true]",
  "[data-no-pull-refresh]",
].join(", ");

export type PullToRefreshStatus = "idle" | "pulling" | "armed" | "refreshing";

export interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
  threshold?: number;
}

export interface UsePullToRefreshResult {
  pull: number;
  progress: number;
  status: PullToRefreshStatus;
  refreshing: boolean;
}

function isScrollable(node: HTMLElement) {
  const style = window.getComputedStyle(node);
  const overflowY = style.overflowY;
  if (overflowY !== "auto" && overflowY !== "scroll" && overflowY !== "overlay") {
    return false;
  }
  return node.scrollHeight > node.clientHeight + 1;
}

function canStartFrom(target: EventTarget | null) {
  if (!(target instanceof Element)) return true;
  if (target.closest(SKIP_SELECTOR)) return false;
  let node: HTMLElement | null = target instanceof HTMLElement ? target : target.parentElement;
  while (node && node !== document.body) {
    if (isScrollable(node) && node.scrollTop > 1) return false;
    node = node.parentElement;
  }
  return window.scrollY <= 1 && document.documentElement.scrollTop <= 1;
}

export function usePullToRefresh({
  onRefresh,
  disabled = false,
  threshold = DEFAULT_THRESHOLD,
}: UsePullToRefreshOptions): UsePullToRefreshResult {
  const [pull, setPull] = useState(0);
  const [status, setStatus] = useState<PullToRefreshStatus>("idle");
  const startRef = useRef<{ pointerId: number; y: number } | null>(null);
  const pullRef = useRef(0);
  const statusRef = useRef<PullToRefreshStatus>("idle");
  const onRefreshRef = useRef(onRefresh);
  const thresholdRef = useRef(threshold);
  const disabledRef = useRef(disabled);
  const reducedMotionRef = useRef(false);

  onRefreshRef.current = onRefresh;
  thresholdRef.current = threshold;
  disabledRef.current = disabled;
  statusRef.current = status;

  const setPullBoth = useCallback((value: number) => {
    pullRef.current = value;
    setPull(value);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = media.matches;
    const onChange = () => {
      reducedMotionRef.current = media.matches;
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (disabled) return;

    const onMove = (event: PointerEvent) => {
      const start = startRef.current;
      if (!start || event.pointerId !== start.pointerId) return;
      if (statusRef.current === "refreshing") return;

      const delta = event.clientY - start.y;
      if (delta <= 8) {
        if (delta <= 0) {
          setPullBoth(0);
          setStatus("idle");
        }
        return;
      }

      event.preventDefault();
      const next = Math.min(MAX_PULL, delta * RESISTANCE);
      setPullBoth(next);
      setStatus(next >= thresholdRef.current ? "armed" : "pulling");
    };

    const finish = async (event: PointerEvent) => {
      const start = startRef.current;
      if (!start || event.pointerId !== start.pointerId) return;
      startRef.current = null;

      if (statusRef.current === "refreshing") return;

      const shouldRefresh = pullRef.current >= thresholdRef.current;
      if (!shouldRefresh) {
        setPullBoth(0);
        setStatus("idle");
        return;
      }

      setStatus("refreshing");
      setPullBoth(reducedMotionRef.current ? thresholdRef.current : 76);
      try {
        await onRefreshRef.current();
      } finally {
        setPullBoth(0);
        setStatus("idle");
      }
    };

    const onDown = (event: PointerEvent) => {
      if (disabledRef.current) return;
      if (!event.isPrimary || event.button !== 0) return;
      if (statusRef.current === "refreshing") return;
      if (!canStartFrom(event.target)) return;

      startRef.current = { pointerId: event.pointerId, y: event.clientY };
    };

    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);

    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [disabled, setPullBoth]);

  return {
    pull,
    progress: Math.min(1, pull / threshold),
    status,
    refreshing: status === "refreshing",
  };
}
