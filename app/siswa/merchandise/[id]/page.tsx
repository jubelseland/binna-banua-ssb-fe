"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Heart, Star, Minus, Plus, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart-store";
import { useWishlistStore } from "@/store/wishlist-store";
import { useTranslation } from "@/store/i18n-store";
import { cn } from "@/lib/utils";
import {
  useMarketplaceProduct,
  useMarketplaceProducts,
} from "@/lib/api/marketplace/use-marketplace";
import { formatPrice } from "../_utils/format-price";
import { selectedSizePrice, toCardProduct, toProductView } from "../_utils/product-view";

export default function MerchandiseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { lang } = useTranslation();
  const { data: rawProduct, isLoading } = useMarketplaceProduct(params.id);
  const { data: catalog = [] } = useMarketplaceProducts();
  const productView = rawProduct ? toProductView(rawProduct, lang) : null;
  const product = productView?.card;
  const { addItem } = useCartStore();

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState(0);
  const [qty, setQty] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const wishlistHas = useWishlistStore((s) => s.has);
  const wishlistToggle = useWishlistStore((s) => s.toggle);
  const isFav = product ? wishlistHas(product.id) : false;

  const activeVariant = productView?.variants[selectedColor];
  const sizes = activeVariant?.sizes.map((item) => item.size) ?? product?.sizes ?? [];
  const unitPrice = productView
    ? selectedSizePrice(productView.variants, selectedColor, selectedSize, product?.price ?? 0)
    : 0;
  const heroImage = activeVariant?.image || product?.image;
  const related = useMemo(
    () =>
      catalog
        .filter((item) => item.id !== params.id)
        .slice(0, 2)
        .map((item) => toCardProduct(item, lang)),
    [catalog, lang, params.id],
  );

  React.useEffect(() => {
    const next = activeVariant?.sizes.map((item) => item.size) ?? product?.sizes ?? [];
    setSelectedSize((current) =>
      current && next.includes(current) ? current : (next[1] ?? next[0] ?? null),
    );
  }, [activeVariant?.id, product?.id]);

  if (isLoading && !product) {
    return (
      <div className="min-h-screen bg-[#f8f7ff] pb-8">
        <div className="sticky top-0 z-30 bg-[#f8f7ff]/90 backdrop-blur-md px-4 py-3 flex items-center justify-between">
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200" />
          <div className="h-4 w-20 rounded bg-slate-200" />
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200" />
        </div>
        <div className="px-4 max-w-lg mx-auto space-y-4">
          <div className="aspect-[1.05] rounded-[24px] bg-white border border-slate-100 animate-pulse" />
          <div className="h-56 rounded-[28px] bg-white border border-slate-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product || !productView) {
    return (
      <div className="min-h-screen bg-[#f8f7ff] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-sm font-bold text-slate-700">
          Produk tidak ditemukan
        </p>
        <button
          onClick={() => router.push("/siswa/merchandise")}
          className="mt-3 px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold"
        >
          Kembali ke Store
        </button>
      </div>
    );
  }

  const fmt = (n: number) => formatPrice(n, lang);
  const price = unitPrice * qty;

  const handleAdd = () => {
    if (!selectedSize) {
      toast.error("Pilih ukuran dulu");
      return;
    }
    for (let i = 0; i < qty; i++)
      addItem({
        id: product.id,
        name: product.name,
        price: unitPrice,
        image: heroImage || product.image,
      });
    toast.success("Masuk keranjang", {
      description: `${product.shortName} • ${selectedSize} • x${qty}`,
    });
  };

  const handleBuy = () => {
    handleAdd();
    router.push("/siswa/keranjang");
  };

  return (
    <div className="min-h-screen bg-[#f8f7ff] pb-8">
      <div className="sticky top-0 z-30 bg-[#f8f7ff]/90 backdrop-blur-md px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center active:scale-95 transition shadow-sm"
        >
          <ArrowLeft className="w-5 h-5 text-slate-700" />
        </button>
        <h1 className="text-[16px] font-bold text-slate-900">Details</h1>
        <button
          onClick={() => {
            wishlistToggle(product.id);
            toast.success(wishlistHas(product.id) ? "Dihapus dari favorit" : "Ditambah ke favorit");
          }}
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center border shadow-sm active:scale-95 transition",
            isFav
              ? "bg-white border-red-200 text-red-500"
              : "bg-white border-slate-200 text-slate-400",
          )}
        >
          <Heart className={cn("w-5 h-5", isFav && "fill-red-500")} />
        </button>
      </div>

      <div className="px-4 max-w-lg mx-auto">
        <div className="relative bg-[#eef0f6] rounded-[24px] overflow-hidden border border-white shadow-sm">
          <div className="aspect-[1.05] relative">
            <img
              src={heroImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="bg-white rounded-[28px] border border-slate-100 shadow-sm mt-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-black text-slate-900 leading-tight">
                {product.shortName}
              </h2>
              <p className="text-sm text-slate-500">
                {product.name.replace(product.shortName, "").trim() ||
                  product.category}
              </p>
            </div>
            <span className="hidden sm:flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-full">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />{" "}
              {product.rating.toFixed(1)}
            </span>
          </div>

          {(() => {
            const original = product.originalPrice;
            const hasDiscount = !!original && original > unitPrice;
            const percent = hasDiscount
              ? Math.round(((original - unitPrice) / original) * 100)
              : 0;
            const saving = hasDiscount ? original - unitPrice : 0;
            return (
              <div className="mt-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {hasDiscount ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[18px] font-black text-slate-900 leading-none">
                          {fmt(unitPrice)}
                        </span>
                        <span className="text-[13px] font-medium text-slate-400 line-through">
                          {fmt(original!)}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                          -{percent}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-emerald-600">
                        Hemat {fmt(saving)} • Diskon {percent}%
                      </p>
                    </>
                  ) : (
                    <span className="text-[18px] font-black text-slate-900 leading-none">
                      {fmt(unitPrice)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0 pt-1">
                  {productView.variants.map((variant, i) => (
                    <button
                      key={variant.id}
                      onClick={() => setSelectedColor(i)}
                      className={cn(
                        "w-7 h-7 rounded-full border-2 transition",
                        selectedColor === i
                          ? "border-slate-900 scale-110"
                          : "border-white shadow-sm",
                      )}
                      style={{ background: variant.color }}
                      aria-label={variant.name}
                    />
                  ))}
                </div>
              </div>
            );
          })()}

          <div className="mt-5">
            <h3 className="text-sm font-bold text-slate-900 mb-2.5">
              Select Size
            </h3>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => {
                const active = selectedSize === s;
                return (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={cn(
                      "min-w-9 h-9 px-3 rounded-full text-xs font-bold border transition active:scale-95",
                      active
                        ? "bg-[#ede9fe] border-[#4f46e5] text-[#4f46e5]"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300",
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <h3 className="text-sm font-bold text-slate-900">Description</h3>
            <div className={cn("relative overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] mt-1.5", expanded ? "max-h-[260px]" : "max-h-[66px]")}>
              <p className="text-sm text-slate-500 leading-relaxed">{product.description}</p>
              <p className="text-sm text-slate-500 leading-relaxed mt-2">Bahan ringan, jahitan reinforced dan logo bordir premium memastikan daya tahan untuk latihan intensif maupun pemakaian harian.</p>
              {!expanded && <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white via-white/80 to-transparent pointer-events-none" />}
            </div>
            <button
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#4f46e5] hover:text-[#4338ca] active:scale-[0.98] transition"
            >
              {expanded ? "Show less" : "Read more"}
              <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-300", expanded && "rotate-180")} />
            </button>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-full p-1">
              <button
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty(qty + 1)}
                className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <span className="text-sm font-black text-slate-900 ml-auto">
              {fmt(price)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-5">
            <button
              onClick={handleAdd}
              className="h-[52px] rounded-full bg-[#ede9fe] border border-[#ddd6fe] text-[#4f46e5] font-bold text-sm active:scale-[0.98] transition"
            >
              Add to Cart
            </button>
            <button
              onClick={handleBuy}
              className="h-[52px] rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white font-bold text-sm shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition"
            >
              Buy Now
            </button>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">
              You may also like
            </h3>
            <button
              onClick={() => router.push("/siswa/merchandise")}
              className="text-xs font-semibold text-[#4f46e5]"
            >
              See all
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {related.map((p) => (
                <button
                  key={p.id}
                  onClick={() => router.push(`/siswa/merchandise/${p.id}`)}
                  className="bg-white rounded-[20px] overflow-hidden border border-slate-100 text-left shadow-sm active:scale-[0.98] transition"
                >
                  <div className="aspect-square bg-[#f8f7ff] overflow-hidden">
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-bold text-slate-900 line-clamp-1">
                      {p.shortName}
                    </p>
                    <p className="text-xs font-semibold text-slate-600">
                      {fmt(p.price)}
                    </p>
                  </div>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
