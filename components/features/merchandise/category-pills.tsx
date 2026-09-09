"use client";

import { cn } from "@/lib/utils";
import {
  Sparkles,
  Shirt,
  Backpack,
  Footprints,
  LayoutGrid,
} from "lucide-react";

export type CategoryPillItem = {
  id: string;
  label: string;
};

function iconFor(label: string, id: string) {
  const key = `${id} ${label}`.toLowerCase();
  if (id === "all" || key.includes("semua") || key.includes("all")) return LayoutGrid;
  if (key.includes("jersey") || key.includes("kit")) return Shirt;
  if (key.includes("train")) return Sparkles;
  if (key.includes("aksesoris") || key.includes("accessor") || key.includes("bag")) return Backpack;
  if (key.includes("sepatu") || key.includes("foot") || key.includes("shoe")) return Footprints;
  return Shirt;
}

export function CategoryPills({
  value,
  onChange,
  items,
}: {
  value: string;
  onChange: (v: string) => void;
  items: CategoryPillItem[];
}) {
  return (
    <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1 snap-x">
      {items.map((c) => {
        const Icon = iconFor(c.label, c.id);
        const active = value === c.id;
        return (
          <button
            key={c.id}
            onClick={() => onChange(c.id)}
            className={cn(
              "shrink-0 snap-start inline-flex items-center gap-1.5 rounded-full border text-[13px] font-semibold transition-all active:scale-[0.98]",
              "h-8 pl-1 pr-3",
              active
                ? "bg-white text-[#4f46e5] border-transparent"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300",
            )}
          >
            <span
              className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center shrink-0",
                active ? "bg-[#4f46e5] text-white" : "bg-slate-100 text-slate-500",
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
