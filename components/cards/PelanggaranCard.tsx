import React from "react";
import { ChevronDown, ChevronUp, Calendar, UserCheck, Sparkles } from "lucide-react";

export interface DisciplinaryRecord {
  id: string;
  no: number;
  date: string;
  title: string;
  ssbName: string;
  severity: "Ringan" | "Sedang" | "Berat";
  sanction: string;
  issuer: string;
  advice: string;
}

interface PelanggaranCardProps {
  item: DisciplinaryRecord;
  isExpanded: boolean;
  onToggle: (id: string) => void;
}

export function PelanggaranCard({ item, isExpanded, onToggle }: PelanggaranCardProps) {
  let badgeStyle = "bg-amber-50 text-amber-700 border-amber-200";
  if (item.severity === "Sedang") {
    badgeStyle = "bg-orange-50 text-orange-600 border-orange-200/80";
  } else if (item.severity === "Berat") {
    badgeStyle = "bg-red-50 text-red-600 border-red-200";
  }

  return (
    <div className="bg-white border border-slate-100 hover:border-slate-200 rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all overflow-hidden">
      {/* BARIS HEADER CARD (BISA DI-KLIK UNTUK EXPAND/COLLAPSE) */}
      <div
        onClick={() => onToggle(item.id)}
        className="p-4 sm:p-5 flex items-center justify-between cursor-pointer select-none group"
      >
        <div className="flex items-center space-x-3.5 flex-1 min-w-0 pr-2">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-sm flex-shrink-0 group-hover:bg-slate-200 transition-colors">
            #{item.no}
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${badgeStyle}`}>
                {item.severity}
              </span>
              <span className="text-[11px] font-normal text-slate-400 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-slate-400 inline" />
                {item.date}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-800 group-hover:text-sky-600 transition-colors leading-snug truncate">
              {item.title}
            </h3>
          </div>
        </div>

        <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 group-hover:text-slate-600 transition-colors flex-shrink-0">
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </div>

      {/* KONTEN EXPANDED (RINCIAN SANKSI & ANJURAN PELATIH) */}
      {isExpanded && (
        <div className="px-4 sm:px-5 pb-5 pt-1 border-t border-slate-100 bg-slate-50/50 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Nama SSB
              </span>
              <span className="text-xs font-semibold text-slate-700 mt-0.5 block">
                {item.ssbName}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Pemberi Sanksi
              </span>
              <span className="text-xs font-semibold text-slate-700 mt-0.5 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-sky-500 inline flex-shrink-0" />
                <span className="truncate">{item.issuer}</span>
              </span>
            </div>
          </div>

          {/* Kotak Sanksi */}
          <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              ⚖️ Bentuk Sanksi / Tindakan
            </span>
            <p className="text-xs font-semibold text-orange-600 leading-relaxed">
              {item.sanction}
            </p>
          </div>

          {/* Kotak Anjuran & Pesan Pelatih */}
          <div className="bg-sky-50/70 border border-sky-100 p-3.5 rounded-xl text-sky-900 shadow-2xs relative overflow-hidden">
            <div className="flex items-center space-x-1.5 mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              <span className="text-[11px] font-bold tracking-wide uppercase text-sky-700">
                Anjuran & Nasihat Pembinaan
              </span>
            </div>
            <p className="text-xs font-medium leading-relaxed italic text-sky-950/85">
              &ldquo;{item.advice}&rdquo;
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
