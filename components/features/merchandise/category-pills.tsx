"use client";

import { cn } from "@/lib/utils";
import type { MerchCategory } from "@/lib/data/merchandise";
import { MERCH_CATEGORIES } from "@/lib/data/merchandise";
import { Sparkles, Shirt, Backpack, Footprints, LayoutGrid } from "lucide-react";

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
              "shrink-0 snap-start inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold border transition-all active:scale-[0.98]",
              active
                ? "bg-slate-900 text-white border-slate-900 shadow-md"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            )}
          >
            <span
              className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center",
                active ? "bg-white text-slate-900" : "bg-slate-100 text-slate-600"
              )}
            >
              <Icon className="w-4 h-4" />
            </span>
            {c.label}
          </button>
        );
      })}
    </div>
  );
}
