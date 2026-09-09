import { resolveAvatarUrl } from "@/lib/auth/config";
import type { LanguageCode } from "@/lib/i18n/dictionaries";
import type {
  LocalizedText,
  MarketplaceOrder,
  MarketplaceOrderItem,
  MarketplaceProduct,
} from "./marketplace.schemas";

export function pickLocalized(value?: LocalizedText | null, lang: LanguageCode = "id") {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  const localized = lang === "en" ? value.en : value.id;
  return (localized || value.id || value.en || "").trim();
}

export function resolveProductImage(path?: string | null) {
  if (!path?.trim()) return "";
  const trimmed = path.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  const resolved = resolveAvatarUrl(trimmed);
  return resolved === "/agim.png" ? "" : resolved;
}

export function getProductStock(product: MarketplaceProduct) {
  const variantStock = product.variants.reduce(
    (sum, variant) =>
      sum + variant.sizes.reduce((inner, size) => inner + (size.stock_quantity || 0), 0),
    0,
  );
  return Math.max(product.stock_quantity || 0, variantStock);
}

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
  return getOrderItemImagePath(item) || "";
}

export function getOrderItemImagePath(item: MarketplaceOrderItem) {
  return item.image_path?.trim() || item.image_url?.trim() || item.image?.trim() || null;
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
