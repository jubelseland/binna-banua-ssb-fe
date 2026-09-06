"use client";

import { cn } from "@/lib/utils";
import type { MerchCategory } from "@/lib/data/merchandise";
import { MERCH_CATEGORIES } from "@/lib/data/merchandise";
import {
  Sparkles,
  Shirt,
  Backpack,
  Footprints,
  LayoutGrid,
} from "lucide-react";

const icons: Record<MerchCategory, React.ElementType> = {
  all: LayoutGrid,
  jersey: Shirt,
  training: Sparkles,
  accessories: Backpack,
  footwear: Footprints,
};

export function CategoryPills({
  value,
  onChange,
}: {
  value: MerchCategory;
  onChange: (v: MerchCategory) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1 -mx-1 px-1 snap-x">
      {MERCH_CATEGORIES.map((c) => {
        const Icon = icons[c.id];
        const active = value === c.id;
        return (
          <button
            key={c.id}
            onClick={() => onChange(c.id)}
            className={cn(
              "shrink-0 snap-start inline-flex items-center gap-2.5 rounded-full border text-sm font-medium transition-all active:scale-[0.98]",
              "h-10 px-4",
              active
                ? "bg-[#4f46e5] text-white border-[#4f46e5] shadow-[0_4px_12px_rgba(79,70,229,0.25)]"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300",
            )}
          >
            <span
              className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center shrink-0",
                active
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-500",
              )}
            >
              <Icon className="w-3.5 h-3.5" />
            </span>
            {c.label}
          </button>
        );
      })}
    </div>
  );
}
