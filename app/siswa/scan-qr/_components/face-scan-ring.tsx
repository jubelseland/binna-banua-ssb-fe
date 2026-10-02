"use client";

import type { ScreenOval } from "../_utils/face-detect";

interface FaceScanRingProps {
  oval: ScreenOval;
  locked: boolean;
}

const TICK_COUNT = 40;

export function FaceScanRing({ oval, locked }: FaceScanRingProps) {
  const ticks = Array.from({ length: TICK_COUNT }, (_, index) => {
    const angle = (index / TICK_COUNT) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(angle);
    const py = Math.sin(angle);
    const x = oval.cx + oval.rx * px;
    const y = oval.cy + oval.ry * py;
    const nx = px / Math.max(oval.rx, 1);
    const ny = py / Math.max(oval.ry, 1);
    const nlen = Math.hypot(nx, ny) || 1;
    const ux = nx / nlen;
    const uy = ny / nlen;
    const inner = locked ? 2.5 : 1.5;
    const outer = locked ? 11 : 8;

    return {
      x1: x - ux * inner,
      y1: y - uy * inner,
      x2: x + ux * outer,
      y2: y + uy * outer,
    };
  });

  const stroke = locked ? "#2EE6C5" : "#FB7185";

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
      aria-hidden
    >
      <g
        style={{
          filter: locked
            ? "drop-shadow(0 0 12px rgba(46,230,197,0.55))"
            : "drop-shadow(0 0 8px rgba(251,113,133,0.4))",
        }}
      >
        {ticks.map((tick, index) => (
          <line
            key={index}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={stroke}
            strokeWidth={locked ? 2.8 : 2.4}
            strokeLinecap="round"
            opacity={locked ? 0.96 : 0.88}
          />
        ))}
      </g>
    </svg>
  );
}
