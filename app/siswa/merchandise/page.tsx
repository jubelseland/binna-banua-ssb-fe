"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShoppingCart, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useCartStore } from "@/store/cart-store";
import { useTranslation } from "@/store/i18n-store";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { MERCH_PRODUCTS, type MerchCategory } from "@/lib/data/merchandise";
import { ProductCard } from "@/components/features/merchandise/product-card";
import { CategoryPills } from "@/components/features/merchandise/category-pills";
import { SearchBar } from "@/components/features/merchandise/search-bar";
import { cn } from "@/lib/utils";

export default function MerchandisePage() {
  const router = useRouter();
  const { t, lang } = useTranslation();
  const { addItem, getTotalItems } = useCartStore();
  const totalItems = getTotalItems();

  const [q, setQ] = useState("");
  const debouncedQ = useDebounce(q, 350);
  const [cat, setCat] = useState<MerchCategory>("all");
  const [favs, setFavs] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    let r = MERCH_PRODUCTS;
    if (cat !== "all") r = r.filter((p) => p.category === cat);
    if (debouncedQ.trim()) {
      const s = debouncedQ.toLowerCase();
      r = r.filter(
        (p) =>
          p.name.toLowerCase().includes(s) ||
          p.shortName.toLowerCase().includes(s) ||
          p.category.includes(s),
      );
    }
    return r;
  }, [cat, debouncedQ]);

  const toggleFav = (id: string) => {
    setFavs((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const handleAdd = (p: (typeof MERCH_PRODUCTS)[0]) => {
    if (!p.inStock) {
      toast.error("Stok habis", {
        description: `${p.name} sedang tidak tersedia.`,
      });
      return;
    }
    addItem({ id: p.id, name: p.name, price: p.price, image: p.image });
    toast.success("Masuk keranjang", {
      description: `${p.shortName} ditambahkan.`,
    });
  };

  const formatPrice = (n: number) =>
    lang === "id"
      ? new Intl.NumberFormat("id-ID", {
          style: "currency",
          currency: "IDR",
          maximumFractionDigits: 0,
        }).format(n)
      : new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }).format(Math.round(n / 16000));

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#f8f7ff] text-slate-800 pb-28">
      <div className="bg-white/90 backdrop-blur-md px-4 pt-6 pb-3 sticky top-0 z-30 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 active:scale-95 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[18px] font-black tracking-tight text-slate-900 uppercase">
            SSB <span className="text-[#4f46e5]">STORE</span>
          </h1>
        </div>
        <button
          onClick={() => router.push("/siswa/keranjang")}
          className="relative w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center active:scale-95 transition"
        >
          <ShoppingCart className="w-5 h-5" />
          {totalItems > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center border-2 border-white">
              {totalItems}
            </span>
          )}
        </button>
      </div>

      <div className="px-4 pt-5 pb-3 space-y-4 max-w-lg mx-auto w-full">
        <div className="space-y-1">
          <h2 className="text-[26px] font-black leading-none tracking-tight text-slate-900">
            {t("student_merch_header_title")}
            <span className="block bg-gradient-to-r from-[#4f46e5] to-indigo-400 bg-clip-text text-transparent font-black text-[22px] mt-0.5">
              {t("student_merch_header_subtitle")}
            </span>
          </h2>
          <p className="text-[12px] font-medium tracking-wide text-slate-400">
            {t("student_merch_wear_passion")} • SSB Binna Banua
          </p>
        </div>
        <SearchBar
          value={q}
          onChange={setQ}
          placeholder={t("student_merch_search_placeholder")}
          onFilterClick={() => toast.info("Filter lanjutan segera hadir")}
        />
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-sm font-bold text-slate-900">
              {t("student_merch_category")}
            </span>
            <button
              onClick={() => setCat("all")}
              className="text-xs font-semibold text-[#4f46e5] hover:text-[#4338ca]"
            >
              {t("student_merch_see_all")}
            </button>
          </div>
          <CategoryPills value={cat} onChange={setCat} />
        </div>
      </div>

      <div className="px-3 max-w-lg mx-auto w-full">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-[24px] p-8 text-center border border-slate-100 mx-1">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
              <Sparkles className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              {t("student_merch_no_product")}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {t("student_merch_no_product_desc")}
            </p>
            <button
              onClick={() => {
                setQ("");
                setCat("all");
              }}
              className="mt-4 px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold"
            >
              {t("student_merch_reset_filter")}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 pb-6">
              {filtered.map((p, index) => (
                <div
                  key={p.id}
                  className={cn(index % 2 === 1 && "translate-y-3")}
                >
                  <ProductCard
                    product={p}
                    isFav={favs.has(p.id)}
                    onToggleFav={() => toggleFav(p.id)}
                    onAdd={() => handleAdd(p)}
                    onClick={() => router.push(`/siswa/merchandise/${p.id}`)}
                    variant="compact"
                  />
                </div>
              ))}
            </div>
            <div className="bg-white rounded-[24px] p-4 border border-slate-100 flex items-center justify-between mx-1 mt-2">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#4f46e5] uppercase">
                  {t("student_merch_exclusive_collection")}
                </p>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  {t("student_merch_world_cup")}
                </p>
                <p className="text-xs text-slate-500">
                  {t("student_merch_world_cup_desc")}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">
                  {t("student_merch_start_from")}
                </p>
                <p className="text-sm font-black text-slate-900">
                  {formatPrice(285000)}
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      <MobileDock />
    </div>
  );
}
