"use client";

import { LayoutGrid, Shirt } from "lucide-react";
import { cn } from "@/lib/utils";
import { FontAwesomeIcon } from "@/components/ui/font-awesome-icon";

export type CategoryPillItem = {
  id: string;
  label: string;
  icon?: string | null;
};

type CategoryAccent = {
  active: string;
  inactive: string;
};

const DEFAULT_ACCENT: CategoryAccent = {
  active: "bg-slate-700 text-white",
  inactive: "bg-slate-100 text-slate-500",
};

const CATEGORY_ACCENTS: Array<{ matches: string[]; accent: CategoryAccent }> = [
  {
    matches: ["all", "semua"],
    accent: {
      active: "bg-[#4f46e5] text-white",
      inactive: "bg-indigo-50 text-[#4f46e5]",
    },
  },
  {
    matches: ["jersey", "shirt", "kaos"],
    accent: {
      active: "bg-orange-500 text-white",
      inactive: "bg-orange-50 text-orange-500",
    },
  },
  {
    matches: ["celana", "training", "pants"],
    accent: {
      active: "bg-amber-400 text-amber-950",
      inactive: "bg-amber-50 text-amber-600",
    },
  },
  {
    matches: ["sepatu", "footwear", "shoe"],
    accent: {
      active: "bg-sky-500 text-white",
      inactive: "bg-sky-50 text-sky-600",
    },
  },
  {
    matches: ["accessor", "aksesor"],
    accent: {
      active: "bg-violet-500 text-white",
      inactive: "bg-violet-50 text-violet-600",
    },
  },
];

function getCategoryAccent(id: string, label: string) {
  const haystack = `${id} ${label}`.toLocaleLowerCase("id-ID");
  return CATEGORY_ACCENTS.find(({ matches }) => matches.some((match) => haystack.includes(match)))?.accent
    ?? DEFAULT_ACCENT;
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
        const active = value === c.id;
        const accent = getCategoryAccent(c.id, c.label);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onChange(c.id)}
            aria-pressed={active}
            className={cn(
              "shrink-0 snap-start inline-flex items-center gap-1.5 rounded-full border text-[13px] font-semibold transition-all active:scale-[0.98]",
              "h-8 pl-1 pr-3",
              active
                ? "bg-white text-slate-800 border-transparent shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300",
            )}
          >
            <span
              className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center shrink-0",
                active ? accent.active : accent.inactive,
              )}
            >
              <CategoryIcon id={c.id} icon={c.icon} />
            </span>
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

function CategoryIcon({ id, icon }: { id: string; icon?: string | null }) {
  if (id === "all") {
    return <LayoutGrid className="w-3.5 h-3.5" />;
  }

  if (icon?.trim()) {
    return <FontAwesomeIcon icon={icon} className="text-[13px] leading-none" />;
  }

  return <Shirt className="w-3.5 h-3.5" />;
}
