"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCartStore, toCheckoutItems } from "@/store/cart-store";
import { useTranslation } from "@/store/i18n-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useCreateMarketplaceOrder } from "@/lib/api/marketplace/use-marketplace";
import { ProductImage } from "@/components/features/merchandise/product-image";

export default function CartPage() {
  const router = useRouter();
  const { lang, t } = useTranslation();
  const { items, removeItem, updateQty, clearCart, getTotalPrice } = useCartStore();
  const createOrder = useCreateMarketplaceOrder();
  const [code, setCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [codeApplied, setCodeApplied] = useState(false);

  const fmt = (n: number) =>
    lang === "id"
      ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n)
      : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Math.round(n / 16000));
  const fmtUSD = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);

  const subtotal = getTotalPrice();
  const discountVal = discount;
  const total = Math.max(0, subtotal - discountVal);

  const applyCode = () => {
    if (!code.trim()) {
      toast.error("Masukkan kode diskon");
      return;
    }
    if (code.toUpperCase() === "BINNA10") {
      const d = Math.round(subtotal * 0.1);
      setDiscount(d);
      setCodeApplied(true);
      toast.success("Kode diterapkan", { description: "Diskon 10% aktif" });
    } else if (code.toUpperCase() === "FREESHIP") {
      setDiscount(15000);
      setCodeApplied(true);
      toast.success("Kode diterapkan", { description: "Potongan Rp15.000" });
    } else {
      toast.error("Kode tidak valid", { description: "Coba BINNA10 atau FREESHIP" });
    }
  };

  const handleCheckout = async () => {
    if (items.length === 0 || createOrder.isPending) return;
    try {
      const response = await createOrder.mutateAsync({
        items: toCheckoutItems(items),
      });
      const orderId = response.data?.id;
      if (!orderId) throw new Error("missing-order");
      clearCart();
      toast.success(t("student_merch_cart_toast_success"), {
        description: t("student_merch_cart_toast_desc"),
      });
      router.push(`/siswa/merchandise/pembayaran/${orderId}`);
    } catch (error) {
      toast.error(t("student_merch_cart_toast_error"), {
        description:
          error instanceof Error ? error.message : t("student_merch_cart_toast_error_desc"),
      });
    }
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#f8f7ff] text-slate-800 pb-8">
      <div className="bg-[#f8f7ff]/90 backdrop-blur-md px-4 pt-6 pb-3 sticky top-0 z-30 flex items-center justify-between">
        <button onClick={() => router.back()} className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm active:scale-95 transition">
          <ArrowLeft className="w-5 h-5 text-slate-700" />
        </button>
        <h1 className="text-[16px] font-bold text-slate-900">My Cart</h1>
        <button className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-sm">
          <Heart className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 max-w-lg mx-auto w-full flex-1 space-y-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center pt-16 pb-10 text-center">
            <div className="w-24 h-24 bg-white rounded-[28px] border border-slate-100 flex items-center justify-center mb-6 shadow-sm">
              <ShoppingBag className="w-10 h-10 text-slate-300" />
            </div>
            <h2 className="text-lg font-black text-slate-800">Keranjang Kosong</h2>
            <p className="text-sm text-slate-500 max-w-[260px] mt-1 leading-relaxed">Belum ada merchandise di keranjang. Yuk jelajahi koleksi eksklusif kami.</p>
            <button onClick={() => router.push("/siswa/merchandise")} className="mt-6 bg-[#4f46e5] text-white font-bold px-8 py-3.5 rounded-full hover:bg-[#4338ca] transition active:scale-95">
              Mulai Belanja
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="bg-white rounded-[20px] border border-slate-100 shadow-sm p-3 flex gap-3">
                  <div className="w-[92px] h-[92px] rounded-[16px] overflow-hidden bg-[#f3f1ff] flex-shrink-0 border border-slate-100">
                    <ProductImage
                      path={item.imagePath}
                      alt={item.name}
                      labeled
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 py-0.5 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-bold text-slate-900 leading-tight truncate pr-2">{item.name}</h3>
                        <p className="text-xs text-slate-500 mt-1 truncate">
                          {[item.variantName || t("student_merch_cart_variant_default"), item.size]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <button onClick={() => removeItem(item.id)} className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-red-500 hover:border-red-200 transition shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-auto">
                      <span className="text-[14px] font-black text-slate-900">{fmt(item.price)}</span>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => updateQty(item.id, item.quantity - 1)} className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 active:scale-95 transition">
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-bold">{item.quantity}</span>
                        <button onClick={() => updateQty(item.id, item.quantity + 1)} className="w-7 h-7 rounded-full bg-[#4f46e5] text-white flex items-center justify-center active:scale-95 transition">
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

              <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm p-4 space-y-3">
                {/*featured for voucher product*/}
              {/*<div className="flex items-center gap-2 bg-[#f8f7ff] rounded-full p-1.5 border border-slate-100">
                <div className="flex-1 flex items-center gap-2 px-3">
                  <Tag className="w-4 h-4 text-slate-400" />
                  <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter Discount Code" className="flex-1 bg-transparent text-sm placeholder:text-slate-400 focus:outline-none" />
                </div>
                <button onClick={applyCode} className="px-5 py-2 rounded-full bg-[#ede9fe] border border-[#ddd6fe] text-[#4f46e5] text-sm font-bold active:scale-95 transition">
                  Apply
                </button>
              </div>*/}

              {codeApplied && (
                <p className="text-xs font-semibold text-emerald-600 px-1">✓ Kode {code.toUpperCase()} diterapkan</p>
              )}

              <div className="space-y-2.5 pt-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Sub Total :</span>
                  <span className="font-semibold text-[#4f46e5]">{fmt(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Discount :</span>
                  <span className="font-semibold text-[#4f46e5]">{discountVal ? `- ${fmt(discountVal)}` : fmt(0)}</span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-slate-100">
                  <span className="font-bold text-slate-800">Total :</span>
                  <span className="font-black text-[#4f46e5]">{fmt(total)}</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={createOrder.isPending}
              className="w-full h-[52px] rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white font-bold text-sm shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition disabled:opacity-70"
            >
              {createOrder.isPending ? "..." : "Checkout"}
            </button>
            <p className="text-[11px] text-center text-slate-400">Gunakan BINNA10 untuk 10% off • FREESHIP potongan 15k</p>
          </>
        )}
      </div>

      <MobileDock />
    </div>
  );
}
