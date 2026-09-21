"use client";

import { useEffect } from "react";

export function VisualViewportInsets() {
  useEffect(() => {
    const root = document.documentElement;

    const apply = () => {
      const viewport = window.visualViewport;
      const offsetTop = Math.round(viewport?.offsetTop ?? 0);
      const height = Math.round(viewport?.height ?? window.innerHeight);
      const overlap = viewport
        ? Math.max(0, window.innerHeight - viewport.height - offsetTop)
        : 0;
      const keyboardOpen = overlap > 80;

      root.style.setProperty("--app-height", `${height}px`);
      root.style.setProperty("--vv-bottom", `${Math.round(overlap)}px`);
      root.style.setProperty("--vv-offset-top", `${offsetTop}px`);
      root.dataset.keyboard = keyboardOpen ? "open" : "closed";
      window.scrollTo(0, 0);
    };

    apply();
    window.visualViewport?.addEventListener("resize", apply);
    window.visualViewport?.addEventListener("scroll", apply);
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", apply);

    return () => {
      window.visualViewport?.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
      window.removeEventListener("orientationchange", apply);
      delete root.dataset.keyboard;
    };
  }, []);

  return null;
}
