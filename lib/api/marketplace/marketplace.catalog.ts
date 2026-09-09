import type { LanguageCode } from "@/lib/i18n/dictionaries";
import type { MarketplaceOrder, MarketplaceOrderItem } from "./marketplace.schemas";

export const STATIC_QRIS_SRC = "/images/merchandise/qris-static.svg";

export type MarketplaceOrderPhase = "waiting" | "paid" | "cancelled";

export function formatMerchPrice(amount: number, lang: LanguageCode = "id") {
  if (lang === "en") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Math.round(amount / 16000));
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getOrderTotal(order?: MarketplaceOrder | null) {
  if (!order) return 0;
  if (typeof order.grand_total === "number") return order.grand_total;
  if (typeof order.total_amount === "number") return order.total_amount;
  if (typeof order.total === "number") return order.total;
  return order.items.reduce((sum, item) => sum + getOrderItemSubtotal(item), 0);
}

export function getOrderItemName(item: MarketplaceOrderItem) {
  return item.name?.trim() || item.product_name?.trim() || "Merchandise";
}

export function getOrderItemImage(item: MarketplaceOrderItem) {
  return item.image_url || item.image || "/j1.jpg";
}

export function getOrderItemSubtotal(item: MarketplaceOrderItem) {
  if (typeof item.subtotal === "number") return item.subtotal;
  const unit = item.unit_price ?? item.price ?? 0;
  return unit * (item.quantity || 1);
}

export function getOrderQrisSrc(order?: MarketplaceOrder | null) {
  return order?.qris_image_url?.trim() || STATIC_QRIS_SRC;
}

export function normalizeOrderStatus(status?: string | null): MarketplaceOrderPhase {
  const value = (status || "").toLowerCase().replace(/[\s-]+/g, "_");
  if (
    value.includes("cancel") ||
    value.includes("void") ||
    value.includes("reject") ||
    value.includes("expired")
  ) {
    return "cancelled";
  }
  if (
    value.includes("success") ||
    value.includes("paid") ||
    value.includes("complete") ||
    value.includes("confirm") ||
    value.includes("settled")
  ) {
    return "paid";
  }
  return "waiting";
}

export function isWaitingOrder(order?: MarketplaceOrder | null) {
  return normalizeOrderStatus(order?.status) === "waiting";
}
