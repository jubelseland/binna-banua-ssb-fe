"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, ShoppingBag, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";

export default function CartPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { items, removeItem, clearCart, getTotalPrice } = useCartStore();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  const subtotal = getTotalPrice();
  const grandTotal = subtotal;

  const handleCheckout = () => {
    if (items.length === 0) return;
    
    toast.success(t("student_merch_cart_toast_success"), {
      description: t("student_merch_cart_toast_desc"),
      duration: 4000,
    });
    
    // Hapus keranjang lalu kembali ke store setelah 2 detik
    setTimeout(() => {
      clearCart();
      router.push("/siswa/merchandise");
    }, 2000);
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-28">
      {/* HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center space-x-3.5">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-900 leading-tight">
          {t("student_merch_cart_title")}
        </h1>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full flex-1">
        
        {items.length === 0 ? (
          // EMPTY STATE
          <div className="h-full flex flex-col items-center justify-center pt-20 pb-10 text-center">
            <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
              <ShoppingBag className="w-10 h-10 text-slate-300" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">{t("student_merch_cart_empty_title")}</h2>
            <p className="text-sm text-slate-500 max-w-[250px] mb-8 leading-relaxed">
              {t("student_merch_cart_empty_desc")}
            </p>
            <button 
              onClick={() => router.push("/siswa/merchandise")}
              className="bg-blue-600 text-white font-bold px-8 py-3.5 rounded-xl hover:bg-blue-700 transition-colors active:scale-95 cursor-pointer"
            >
              {t("student_merch_cart_start")}
            </button>
          </div>
        ) : (
          // CART ITEMS
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.id} className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex gap-4 items-center">
                <div className="w-20 h-20 bg-slate-100 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm text-slate-900 leading-tight truncate mb-1">
                    {item.name}
                  </h3>
                  <div className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md inline-block mb-2">
                    {t("student_merch_cart_qty")}: {item.quantity}
                  </div>
                  <div className="font-black text-blue-600 text-sm">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
                <button 
                  onClick={() => removeItem(item.id)}
                  className="w-10 h-10 flex items-center justify-center text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors flex-shrink-0"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}

            {/* RINGKASAN PEMBAYARAN */}
            <div className="mt-8 bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm space-y-3">
              <h3 className="font-bold text-slate-800 mb-4">{t("student_merch_cart_summary")}</h3>
              
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">{t("student_merch_cart_subtotal")} ({items.reduce((acc, curr) => acc + curr.quantity, 0)} {t("student_merch_cart_item")})</span>
                <span className="font-medium text-slate-700">{formatPrice(subtotal)}</span>
              </div>
              
              <div className="pt-3 border-t border-slate-100 flex justify-between items-center mt-2">
                <span className="font-bold text-slate-800">{t("student_merch_cart_total")}</span>
                <span className="text-lg font-black text-blue-600">{formatPrice(grandTotal)}</span>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* FLOATING CHECKOUT BUTTON */}
      {items.length > 0 && (
        <div className="fixed bottom-[80px] left-1/2 -translate-x-1/2 w-full max-w-lg px-5 z-40">
          <button 
            onClick={handleCheckout}
            className="w-full bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-xl shadow-slate-900/20 active:scale-95 cursor-pointer"
          >
            <CreditCard className="w-5 h-5" />
            {t("student_merch_cart_checkout")}
          </button>
        </div>
      )}

      <MobileDock />
    </div>
  );
}
