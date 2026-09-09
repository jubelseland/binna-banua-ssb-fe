import { getProductById } from "@/lib/data/merchandise";
import type {
  CreateMarketplaceOrderPayload,
  MarketplaceOrder,
  MarketplaceOrderItem,
} from "./marketplace.schemas";

const STORAGE_KEY = "ssb-marketplace-orders-mock";

function readOrders(): MarketplaceOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MarketplaceOrder[]) : [];
  } catch {
    return [];
  }
}

function writeOrders(orders: MarketplaceOrder[]) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

function makeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `ord-${Date.now()}`;
}

function toOrderItem(payloadItem: CreateMarketplaceOrderPayload["items"][number]): MarketplaceOrderItem {
  const product = getProductById(payloadItem.product_id);
  const quantity = payloadItem.quantity;
  const unitPrice = product?.price ?? 0;

  return {
    id: `${payloadItem.product_id}-${payloadItem.variant_size_id}`,
    product_id: payloadItem.product_id,
    variant_id: payloadItem.variant_id,
    variant_size_id: payloadItem.variant_size_id,
    name: product?.name ?? "Merchandise",
    product_name: product?.shortName ?? product?.name,
    image: product?.image ?? "/j1.jpg",
    quantity,
    price: unitPrice,
    unit_price: unitPrice,
    subtotal: unitPrice * quantity,
    size: "M",
  };
}

export function createMockMarketplaceOrder(payload: CreateMarketplaceOrderPayload): MarketplaceOrder {
  const items = payload.items.map(toOrderItem);
  const total = items.reduce((sum, item) => sum + (item.subtotal ?? 0), 0);
  const order: MarketplaceOrder = {
    id: makeId(),
    status: "checkout",
    total,
    total_amount: total,
    grand_total: total,
    items,
    created_at: new Date().toISOString(),
    paid_at: null,
    payment_method: "qris",
    qris_image_url: null,
  };

  writeOrders([order, ...readOrders().filter((item) => item.id !== order.id)]);
  return order;
}

export function getMockMarketplaceOrder(orderId: string): MarketplaceOrder | null {
  return readOrders().find((order) => order.id === orderId) ?? null;
}

export function cancelMockMarketplaceOrder(orderId: string): MarketplaceOrder | null {
  const orders = readOrders();
  const current = orders.find((order) => order.id === orderId);
  if (!current) return null;
  const updated: MarketplaceOrder = { ...current, status: "cancelled" };
  writeOrders(orders.map((order) => (order.id === orderId ? updated : order)));
  return updated;
}

export function markMockMarketplaceOrderPaid(orderId: string): MarketplaceOrder | null {
  const orders = readOrders();
  const current = orders.find((order) => order.id === orderId);
  if (!current) return null;
  const updated: MarketplaceOrder = {
    ...current,
    status: "success",
    paid_at: new Date().toISOString(),
  };
  writeOrders(orders.map((order) => (order.id === orderId ? updated : order)));
  return updated;
}
