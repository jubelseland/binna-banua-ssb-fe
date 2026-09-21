"use client";

import { useEffect } from "react";

/**
 * Tracks keyboard overlap for auth compact layout only.
 * Never call window.scrollTo here — on iOS PWA, visualViewport "scroll"
 * fires during normal page scroll and would yank every page back to top.
 */
export function VisualViewportInsets() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;

    const apply = () => {
      const viewport = window.visualViewport;
      const layoutHeight = Math.round(window.innerHeight);
      const vvHeight = Math.round(viewport?.height ?? layoutHeight);
      const offsetTop = Math.round(viewport?.offsetTop ?? 0);
      const overlap = viewport
        ? Math.max(0, layoutHeight - vvHeight - offsetTop)
        : 0;
      const keyboardOpen = overlap > 80;

      // Layout viewport height only (interactive-widget: resizes-content).
      // Do not bind to visualViewport.height — that fights page scroll in PWA.
      root.style.setProperty("--app-height", `${layoutHeight}px`);
      root.style.setProperty("--vv-bottom", `${Math.round(overlap)}px`);
      root.style.setProperty("--vv-offset-top", "0px");
      root.dataset.keyboard = keyboardOpen ? "open" : "closed";
    };

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };

    apply();
    window.visualViewport?.addEventListener("resize", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);

    return () => {
      cancelAnimationFrame(raf);
      window.visualViewport?.removeEventListener("resize", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
      delete root.dataset.keyboard;
      root.style.removeProperty("--vv-bottom");
      root.style.removeProperty("--vv-offset-top");
    };
  }, []);

  return null;
}
