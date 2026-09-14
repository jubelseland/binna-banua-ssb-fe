import { useEffect, useRef, useState } from "react";

const COUNT_UP_DURATION = 720;

export function useCountUp(target: number, duration = COUNT_UP_DURATION) {
  const [value, setValue] = useState(0);
  const previousTargetRef = useRef(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
    }

    const from = previousTargetRef.current;
    previousTargetRef.current = target;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion || from === target) {
      frameRef.current = window.requestAnimationFrame(() => {
        setValue(target);
      });

      return () => {
        if (frameRef.current !== null) {
          window.cancelAnimationFrame(frameRef.current);
        }
      };
    }

    let startedAt: number | null = null;

    const animate = (timestamp: number) => {
      if (startedAt === null) startedAt = timestamp;

      const progress = Math.min(1, (timestamp - startedAt) / duration);
      const easedProgress = 1 - (1 - progress) ** 3;
      const nextValue = Math.round(
        from + (target - from) * easedProgress,
      );

      setValue(nextValue);

      if (progress < 1) {
        frameRef.current = window.requestAnimationFrame(animate);
      }
    };

    frameRef.current = window.requestAnimationFrame(animate);

    return () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
      }
    };
  }, [duration, target]);

  return value;
}
