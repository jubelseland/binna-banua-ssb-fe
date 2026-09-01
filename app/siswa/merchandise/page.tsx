"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShoppingCart, Star, Plus } from "lucide-react";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useCartStore } from "@/store/cart-store";
import { useTranslation } from "@/store/i18n-store";

const PRODUCTS = [
  {
    id: "p1",
    name: "Jersey Eksklusif Norwegia",
    desc: "Edisi Khusus Piala Dunia 2026. Material premium breathable untuk kenyamanan maksimal saat berlatih maupun bersantai.",
    price: 399000,
    image: "/j1.jpg",
    rating: 5.0,
    reviews: 142
  },
  {
    id: "p2",
    name: "Jersey Eksklusif Argentina",
    desc: "Edisi Khusus Piala Dunia 2026. Kain berteknologi tinggi dengan detail bordir emas eksklusif yang mewah.",
    price: 399000,
    image: "/j2.jpg",
    rating: 4.9,
    reviews: 215
  },
  {
    id: "p3",
    name: "Jersey Eksklusif Prancis",
    desc: "Edisi Khusus Piala Dunia 2026. Desain aerodinamis ala juara dunia dengan sentuhan warna biru klasik elegan.",
    price: 399000,
    image: "/j3.jpg",
    rating: 4.8,
    reviews: 98
  },
  {
    id: "p4",
    name: "Jersey Eksklusif Belgia",
    desc: "Edisi Khusus Piala Dunia 2026. Kombinasi warna berani dengan siluet modern, sempurna untuk tampil beda di lapangan.",
    price: 399000,
    image: "/j4.jpg",
    rating: 4.9,
    reviews: 110
  }
];

export default function MerchandisePage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { addItem, getTotalItems } = useCartStore();

  const totalItems = getTotalItems();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleAddToCart = (product: typeof PRODUCTS[0]) => {
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image
    });
    
    toast.success(t("student_merch_added"), {
      description: `${product.name} ${t("student_merch_added_desc")}`,
      duration: 2000,
    });
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-24">
      {/* HEADER PREMIUM */}
      <div className="bg-white/80 backdrop-blur-md px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-black text-slate-900 leading-tight uppercase tracking-wide">
            SSB <span className="text-blue-600">Store</span>
          </h1>
        </div>

        {/* CART BUTTON */}
        <button 
          onClick={() => router.push("/siswa/keranjang")}
          className="relative w-10 h-10 flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-full transition-colors active:scale-95 cursor-pointer"
        >
          <ShoppingCart className="w-5 h-5" />
          {totalItems > 0 && (
            <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white">
              {totalItems}
            </span>
          )}
        </button>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full space-y-6">
        
        {/* BANNER PROMO */}
        <div className="w-full bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500 rounded-full blur-3xl opacity-30 -translate-y-10 translate-x-10"></div>
          <div className="relative z-10">
            <span className="text-[10px] font-bold tracking-widest text-blue-400 uppercase mb-2 block">
              {t("student_merch_exclusive")}
            </span>
            <h2 className="text-2xl font-black leading-tight mb-2">
              World Cup 2026<br/>Premium Series
            </h2>
            <p className="text-xs text-slate-300 font-medium max-w-[200px]">
              {t("student_merch_banner_desc")}
            </p>
          </div>
        </div>

        {/* LIST PRODUK */}
        <div className="space-y-6">
          {PRODUCTS.map((product) => (
            <div key={product.id} className="bg-white rounded-[32px] overflow-hidden shadow-sm border border-slate-100">
              
              {/* IMAGE CONTAINER */}
              <div className="w-full aspect-square bg-slate-100 relative group overflow-hidden">
                <img 
                  src={product.image} 
                  alt={product.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                {/* BADGE EXCLUSIVE */}
                <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider">
                  {t("student_merch_exclusive_badge")}
                </div>
              </div>

              {/* CONTENT CARD */}
              <div className="p-6">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg text-slate-900 leading-tight pr-4">
                    {product.name}
                  </h3>
                  <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span className="text-xs font-bold text-amber-700">{product.rating}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed mb-5">
                  {product.desc}
                </p>

                <div className="flex items-center justify-between mt-auto">
                  <div>
                    <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block mb-0.5">
                      {t("student_merch_special_price")}
                    </span>
                    <span className="text-lg font-black text-slate-900">
                      {formatPrice(product.price)}
                    </span>
                  </div>

                  <button 
                    onClick={() => handleAddToCart(product)}
                    className="w-12 h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-lg shadow-blue-600/30 transition-all active:scale-90"
                  >
                    <Plus className="w-6 h-6" />
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>

      </div>

      <MobileDock />
    </div>
  );
}
