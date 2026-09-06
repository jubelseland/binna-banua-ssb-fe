"use client";

import React from "react";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MerchProduct } from "@/lib/data/merchandise";
import { useTranslation } from "@/store/i18n-store";

export function ProductCard({
  product,
  onAdd,
  onToggleFav,
  isFav,
  onClick,
  variant = "default",
}: {
  product: MerchProduct;
  onAdd: () => void;
  onToggleFav: () => void;
  isFav: boolean;
  onClick: () => void;
  variant?: "default" | "featured" | "compact";
}) {
  const { lang } = useTranslation();
  const fmt = (n: number) =>
    lang === "id"
      ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n)
      : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.round(n / 16000));
  const price = fmt(product.price);

  if (variant === "featured") {
    return (
      <div className="relative group">
        <div
          onClick={onClick}
          className="bg-white rounded-[28px] border border-slate-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-visible"
        >
          <div className="relative aspect-[1.35] bg-[#f8f7ff] rounded-t-[28px] overflow-hidden">
            <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
            <div className="absolute top-3 left-3 flex gap-1.5">
              <span className="bg-slate-900 text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide">
                {(product.badge ?? "EXCLUSIVE").toUpperCase()}
              </span>
              {!product.inStock && <span className="bg-red-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">HABIS</span>}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFav();
              }}
              className={cn(
                "absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur flex items-center justify-center shadow-md border border-white transition-all active:scale-95 z-10",
                isFav ? "text-red-500" : "text-slate-400"
              )}
              aria-label="favorite"
            >
              <Heart className={cn("w-[18px] h-[18px]", isFav && "fill-red-500 text-red-500")} />
            </button>
          </div>

          {product.inStock && (
            <div className="-mt-5 mx-3 relative z-10 flex items-center justify-between">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd();
                }}
                className="flex items-center gap-1.5 bg-white rounded-full p-1 pr-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.14)] border border-slate-100 active:scale-[0.98] transition"
              >
                <span className="w-8 h-8 rounded-full bg-[#4f46e5] flex items-center justify-center text-white shrink-0">
                  <ShoppingCart className="w-4 h-4" />
                </span>
                <span className="text-[13px] font-bold text-slate-800">Shop</span>
              </button>
              <span className="bg-white rounded-full px-3.5 py-2 text-[13px] font-bold text-slate-800 shadow-[0_8px_20px_rgba(0,0,0,0.10)] border border-slate-200">
                {price}
              </span>
            </div>
          )}

          <div className={cn("px-4 pb-4", product.inStock ? "pt-3" : "pt-4")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-slate-900 leading-tight truncate">{product.shortName}</h3>
                <p className="text-xs text-slate-500 leading-tight truncate">{product.name}</p>
              </div>
              <span className="shrink-0 flex items-center gap-1 bg-[#fffbeb] border border-amber-100 px-2.5 py-1 rounded-full text-xs font-bold text-amber-700">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> {product.rating.toFixed(1)}
              </span>
            </div>
            <p className="text-[13px] font-medium text-slate-400 mt-0.5">Sizes In Stock</p>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div
        onClick={onClick}
        className="bg-white rounded-[24px] border border-slate-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden group flex flex-col"
      >
        <div className="relative aspect-square bg-[#f3f1ff] overflow-hidden shrink-0">
          <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
          <span className="absolute top-2.5 left-2.5 bg-slate-900 text-white text-[9px] font-bold px-2.5 py-1 rounded-full tracking-wide">
            {(product.badge ?? product.category).toUpperCase()}
          </span>
          {!product.inStock && (
            <span className="absolute top-2.5 right-2.5 bg-red-500 text-white text-[9px] font-bold px-2 py-1 rounded-full">HABIS</span>
          )}
        </div>
        <div className="p-3 flex flex-col flex-1">
          <h3 className="text-[13px] font-bold text-slate-900 leading-tight line-clamp-1">{product.shortName}</h3>
          <p className="text-[11px] text-slate-500 line-clamp-1 leading-tight">{product.name}</p>
          <div className="mt-1.5 flex items-center gap-1">
            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
            <span className="text-xs font-bold text-slate-800">{product.rating.toFixed(1)}</span>
            <span className="text-[11px] text-slate-400">({product.reviews})</span>
          </div>
          <p className="text-[13px] font-black text-slate-900 mt-1.5">{price}</p>
          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAdd();
              }}
              disabled={!product.inStock}
              className="flex-1 flex items-center justify-center gap-1.5 bg-white rounded-full border border-slate-200 shadow-sm py-2 text-xs font-bold text-slate-700 disabled:opacity-50 active:scale-[0.98] transition"
            >
              <span className="w-6 h-6 rounded-full bg-[#4f46e5] flex items-center justify-center text-white shrink-0">
                <ShoppingCart className="w-3.5 h-3.5" />
              </span>
              Shop
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleFav();
              }}
              className={cn(
                "w-9 h-9 rounded-full bg-white border shadow-sm flex items-center justify-center active:scale-95 transition shrink-0",
                isFav ? "text-red-500 border-red-200 bg-red-50" : "text-slate-400 border-slate-200"
              )}
            >
              <Heart className={cn("w-3.5 h-3.5", isFav && "fill-red-500 text-red-500")} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[28px] overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
      <div onClick={onClick} className="relative aspect-square bg-[#f8f7ff] overflow-hidden cursor-pointer group">
        <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
        <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur text-white text-[10px] font-bold px-3 py-1.5 rounded-full">
          {product.badge ? product.badge.toUpperCase() : "EXCLUSIVE"}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          className={cn(
            "absolute top-3 right-3 w-8 h-8 rounded-full bg-white shadow flex items-center justify-center border border-slate-100 active:scale-95 transition",
            isFav ? "text-red-500" : "text-slate-400"
          )}
        >
          <Heart className={cn("w-4 h-4", isFav && "fill-red-500")} />
        </button>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 onClick={onClick} className="font-bold text-[15px] text-slate-900 leading-tight line-clamp-2 cursor-pointer flex-1">
            {product.name}
          </h3>
          <span className="shrink-0 flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-full border border-amber-100">
            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
            <span className="text-xs font-bold text-amber-700">{product.rating.toFixed(1)}</span>
          </span>
        </div>
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mt-1.5">{product.description}</p>
        <div className="flex items-center justify-between mt-4">
          <div>
            <span className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">Harga Spesial</span>
            <div className="flex items-baseline gap-2">
              <span className="text-[16px] font-black text-slate-900">{price}</span>
              {product.originalPrice && (
                <span className="text-xs line-through text-slate-400">{fmt(product.originalPrice)}</span>
              )}
            </div>
          </div>
          <button
            onClick={onAdd}
            disabled={!product.inStock}
            className="w-11 h-11 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-40 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20 active:scale-95 transition"
          >
            <ShoppingCart className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
