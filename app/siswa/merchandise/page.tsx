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

export default function MerchandisePage() {
  const router = useRouter();
  const { lang } = useTranslation();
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
      r = r.filter((p) => p.name.toLowerCase().includes(s) || p.shortName.toLowerCase().includes(s) || p.category.includes(s));
    }
    return r;
  }, [cat, debouncedQ]);

  const featured = filtered[0];
  const rest = filtered.slice(1);
  const firstRow = rest.slice(0, 2);
  const secondRow = rest.slice(2);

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
      toast.error("Stok habis", { description: `${p.name} sedang tidak tersedia.` });
      return;
    }
    addItem({ id: p.id, name: p.name, price: p.price, image: p.image });
    toast.success("Masuk keranjang", { description: `${p.shortName} ditambahkan.` });
  };

  const formatPrice = (n: number) =>
    lang === "id"
      ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n)
      : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.round(n / 16000));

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

      <div className="px-4 pt-4 pb-2 space-y-4 max-w-lg mx-auto w-full">
        <div>
          <h2 className="text-[28px] font-black leading-none tracking-tight text-slate-900">
            Discover
            <span className="block text-slate-400 font-semibold text-[22px] mt-0.5">Your Best Kits</span>
          </h2>
        </div>

        <SearchBar value={q} onChange={setQ} onFilterClick={() => toast.info("Filter lanjutan segera hadir")} />

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-sm font-bold text-slate-900">Category</span>
            <button onClick={() => setCat("all")} className="text-xs font-medium text-slate-500 hover:text-slate-700">
              See all
            </button>
          </div>
          <CategoryPills value={cat} onChange={setCat} />
        </div>
      </div>

      <div className="px-4 max-w-lg mx-auto w-full space-y-6">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-[24px] p-8 text-center border border-slate-100">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
              <Sparkles className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-sm font-semibold text-slate-700">Tidak ada produk</p>
            <p className="text-xs text-slate-500 mt-1">Coba kata kunci atau kategori lain</p>
            <button
              onClick={() => {
                setQ("");
                setCat("all");
              }}
              className="mt-4 px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <>
            {featured && (
              <ProductCard
                product={featured}
                isFav={favs.has(featured.id)}
                onToggleFav={() => toggleFav(featured.id)}
                onAdd={() => handleAdd(featured)}
                onClick={() => router.push(`/siswa/merchandise/${featured.id}`)}
                variant="featured"
              />
            )}

            {firstRow.length > 0 && (
              <div className="grid grid-cols-2 gap-4 pb-2">
                {firstRow.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    isFav={favs.has(p.id)}
                    onToggleFav={() => toggleFav(p.id)}
                    onAdd={() => handleAdd(p)}
                    onClick={() => router.push(`/siswa/merchandise/${p.id}`)}
                    variant="compact"
                  />
                ))}
              </div>
            )}

            {filtered.length > 3 && (
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-bold text-slate-900">New arrivals</h3>
                <button className="text-xs font-semibold text-[#4f46e5]">See all</button>
              </div>
            )}

            {secondRow.length > 0 && (
              <div className="grid grid-cols-2 gap-4 pb-6">
                {secondRow.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    isFav={favs.has(p.id)}
                    onToggleFav={() => toggleFav(p.id)}
                    onAdd={() => handleAdd(p)}
                    onClick={() => router.push(`/siswa/merchandise/${p.id}`)}
                    variant="compact"
                  />
                ))}
              </div>
            )}

            {filtered.length > 1 && filtered.length <= 3 && secondRow.length === 0 && firstRow.length === 0 && (
              <div className="space-y-4">
                {rest.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    isFav={favs.has(p.id)}
                    onToggleFav={() => toggleFav(p.id)}
                    onAdd={() => handleAdd(p)}
                    onClick={() => router.push(`/siswa/merchandise/${p.id}`)}
                    variant="default"
                  />
                ))}
              </div>
            )}

            <div className="bg-white rounded-[24px] p-4 border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#4f46e5] uppercase">Koleksi Eksklusif</p>
                <p className="text-sm font-bold text-slate-900 mt-1">World Cup 2026 Premium</p>
                <p className="text-xs text-slate-500">Kualitas setara pemain profesional</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Mulai</p>
                <p className="text-sm font-black text-slate-900">{formatPrice(285000)}</p>
              </div>
            </div>
          </>
        )}
      </div>

      <MobileDock />
    </div>
  );
}
