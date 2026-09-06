"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";

export function SearchBar({
  value,
  onChange,
  onFilterClick,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onFilterClick?: () => void;
  placeholder?: string;
}) {
  return (
    <div className="relative flex items-center gap-2">
      <div className="flex-1 relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? "Cari jersey, sepatu, aksesoris..."}
          className="w-full h-[52px] rounded-full bg-white border border-slate-200 pl-11 pr-10 text-[14px] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 shadow-sm"
        />
        {value && (
          <button
            onClick={() => onChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <button
        onClick={onFilterClick}
        className="w-[52px] h-[52px] rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm active:scale-95 transition hover:bg-slate-50"
        aria-label="filter"
      >
        <SlidersHorizontal className="w-5 h-5" />
      </button>
    </div>
  );
}
