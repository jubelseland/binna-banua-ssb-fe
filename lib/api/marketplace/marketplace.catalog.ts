import { resolveAvatarUrl } from "@/lib/auth/config";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import type { LanguageCode } from "@/lib/i18n/dictionaries";
import type {
  LocalizedText,
  MarketplaceCart,
  MarketplaceCartItem,
  MarketplaceOrder,
  MarketplaceOrderItem,
  MarketplaceProduct,
} from "./marketplace.schemas";

const DEFAULT_MARKETPLACE_MEDIA_BASE = "https://pub-d8ff5d84e47e43f3b6e2f21d4a6ea747.r2.dev";

let learnedMediaBase = "";

export function rememberMarketplaceMediaUrl(path?: string | null) {
  const value = path?.trim();
  if (!value?.startsWith("http://") && !value?.startsWith("https://")) return;
  try {
    const url = new URL(value);
    if (url.pathname.includes("/marketplace-")) {
      learnedMediaBase = url.origin;
    }
  } catch {
    // ignore invalid URL
  }
}

export function rememberMarketplaceMediaFromProduct(product?: MarketplaceProduct | null) {
  if (!product) return;
  rememberMarketplaceMediaUrl(product.image_path);
  for (const variant of product.variants ?? []) {
    rememberMarketplaceMediaUrl(variant.image_path);
  }
}

export function getMarketplaceMediaBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_MARKETPLACE_MEDIA_BASE_URL?.replace(/\/+$/, "") ||
    learnedMediaBase ||
    DEFAULT_MARKETPLACE_MEDIA_BASE
  );
}

export function resolveMarketplaceMediaUrl(path?: string | null) {
  const trimmed = path?.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/api/pwa-media")
  ) {
    return toPwaMediaUrl(trimmed);
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    rememberMarketplaceMediaUrl(trimmed);
    return toPwaMediaUrl(trimmed);
  }
  const relative = trimmed.replace(/^\/+/, "").replace(/^storage\//, "");
  return toPwaMediaUrl(`${getMarketplaceMediaBaseUrl()}/${relative}`);
}

export function pickLocalized(value?: LocalizedText | null, lang: LanguageCode = "id") {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  const localized = lang === "en" ? value.en : value.id;
  return (localized || value.id || value.en || "").trim();
}

export function resolveProductImage(path?: string | null) {
  const publicUrl = resolveMarketplaceMediaUrl(path);
  if (publicUrl) return publicUrl;
  if (!path?.trim()) return "";
  const resolved = resolveAvatarUrl(path);
  return resolved === "/agim.png" ? "" : resolved;
}

export function getProductStock(product: MarketplaceProduct) {
  const ownSizeStock = (product.sizes ?? []).reduce(
    (sum, size) => sum + (size.stock_quantity || 0),
    0,
  );
  const variantStock = product.variants.reduce(
    (sum, variant) =>
      sum + variant.sizes.reduce((inner, size) => inner + (size.stock_quantity || 0), 0),
    0,
  );
  return Math.max(product.stock_quantity || 0, ownSizeStock, variantStock);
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

export function getOrderItems(order?: MarketplaceOrder | null) {
  if (!order) return [];
  if (order.items && order.items.length > 0) return order.items;
  return order.order_items ?? [];
}

export function getOrderTotal(order?: MarketplaceOrder | null) {
  if (!order) return 0;
  if (typeof order.grand_total === "number" && order.grand_total > 0) return order.grand_total;
  if (typeof order.total_amount === "number" && order.total_amount > 0) return order.total_amount;
  if (typeof order.total === "number" && order.total > 0) return order.total;
  return getOrderItems(order).reduce((sum, item) => sum + getOrderItemSubtotal(item), 0);
}

export function getOrderItemName(item: MarketplaceOrderItem, lang: LanguageCode = "id") {
  return (
    pickLocalized(item.product_name_snapshot, lang) ||
    item.variant_name_snapshot?.trim() ||
    item.product_name?.trim() ||
    item.name?.trim() ||
    pickLocalized(item.product?.name, lang) ||
    item.variant?.name?.trim() ||
    "Merchandise"
  );
}

type NestedOrderItemImage = MarketplaceOrderItem & {
  variant_size?: {
    image_path?: string | null;
    variant?: {
      image_path?: string | null;
      product?: { image_path?: string | null };
    };
  };
};

export function getOrderItemImageCandidates(item: MarketplaceOrderItem) {
  const nested = item as NestedOrderItemImage;
  const raw = [
    item.variant?.image_path,
    nested.variant_size?.variant?.image_path,
    item.product?.image_path,
    nested.variant_size?.variant?.product?.image_path,
    item.image_path,
    item.image_url,
    item.image,
  ];
  return [...new Set(raw.map((value) => resolveMarketplaceMediaUrl(value)).filter(Boolean))];
}

export function getOrderItemImagePath(item: MarketplaceOrderItem) {
  return getOrderItemImageCandidates(item)[0] ?? null;
}

export function getOrderItemSubtotal(item: MarketplaceOrderItem) {
  if (typeof item.subtotal === "number" && item.subtotal > 0) return item.subtotal;
  const unit = item.unit_price_snapshot ?? item.unit_price ?? item.price ?? 0;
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

export function countWaitingOrders(orders: MarketplaceOrder[] = []) {
  return orders.filter((order) => isWaitingOrder(order)).length;
}

export function getCartItems(cart?: MarketplaceCart | null) {
  return cart?.items ?? [];
}

export function getCartItemProductId(item: MarketplaceCartItem) {
  return item.marketplace_product_id || item.product_id || item.product?.id || "";
}

export function getCartItemVariantId(item: MarketplaceCartItem) {
  return item.marketplace_product_variant_id || item.variant_id || item.variant?.id || "";
}

export function getCartItemSizeId(item: MarketplaceCartItem) {
  return item.marketplace_product_variant_size_id || item.variant_size_id || item.variant_size?.id || "";
}

export function getCartItemName(item: MarketplaceCartItem, lang: LanguageCode = "id") {
  return (
    pickLocalized(item.product?.name, lang) ||
    item.variant?.name?.trim() ||
    "Merchandise"
  );
}

export function getCartItemImagePath(item: MarketplaceCartItem) {
  return (
    resolveMarketplaceMediaUrl(item.variant?.image_path) ||
    resolveMarketplaceMediaUrl(item.product?.image_path) ||
    null
  );
}

export function getCartItemPrice(item: MarketplaceCartItem) {
  return item.variant_size?.price || item.unit_price || item.price || item.product?.price || 0;
}

export function getCartItemSizeLabel(item: MarketplaceCartItem) {
  const size = item.variant_size?.size?.trim() || "";
  if (!size) return "";
  const compact = size.toUpperCase().replace(/[\s-]+/g, "_");
  if (
    compact === "ALL_SIZE" ||
    compact === "ALLSIZE" ||
    compact === "FREE_SIZE" ||
    compact === "ONE_SIZE" ||
    compact === "ONESIZE"
  ) {
    return "All Size";
  }
  return size;
}

export function getCartTotal(cart?: MarketplaceCart | null) {
  return getCartItems(cart).reduce((sum, item) => sum + getCartItemPrice(item) * (item.quantity || 1), 0);
}

export function getCartQuantity(cart?: MarketplaceCart | null) {
  return getCartItems(cart).reduce((sum, item) => sum + (item.quantity || 0), 0);
}

export function getQrisPhotoUrl(data?: { photo_qris?: string | null; qris_url?: string | null; image_url?: string | null; image_path?: string | null } | null) {
  return (
    data?.photo_qris?.trim() ||
    data?.qris_url?.trim() ||
    data?.image_url?.trim() ||
    data?.image_path?.trim() ||
    STATIC_QRIS_SRC
  );
}
