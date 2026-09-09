import { fetchApi } from "@/lib/api/core/api";
import {
  cancelMockMarketplaceOrder,
  createMockMarketplaceOrder,
  getMockMarketplaceOrder,
} from "./marketplace.mock";
import {
  marketplaceOrderResponseSchema,
  type CreateMarketplaceOrderPayload,
  type MarketplaceOrderResponse,
} from "./marketplace.schemas";

/**
 * Live contract (Bruno 90-Shared PWA / 03-Marketplace / 02-Orders):
 *   POST /api/v1/pwa/marketplace/orders
 *   GET  /api/v1/pwa/marketplace/orders/:id
 *   POST /api/v1/pwa/marketplace/orders/:id/cancel
 *
 * Keep this false until catalog/cart IDs come from the live API
 * and the create/detail response body is confirmed.
 */
const MARKETPLACE_ORDER_API_ENABLED = false;

const ORDER_CREATE_PATHS = [
  "/api/v1/pwa/marketplace/orders",
  "/pwa/marketplace/orders",
];

const ORDER_DETAIL_PATHS = (orderId: string) => [
  `/api/v1/pwa/marketplace/orders/${orderId}`,
  `/pwa/marketplace/orders/${orderId}`,
];

const ORDER_CANCEL_PATHS = (orderId: string) => [
  `/api/v1/pwa/marketplace/orders/${orderId}/cancel`,
  `/pwa/marketplace/orders/${orderId}/cancel`,
];

function asOrder(
  data: MarketplaceOrderResponse["data"],
  message = "Berhasil",
): MarketplaceOrderResponse {
  return { success: true, message, data: data ?? null };
}

function wait<T>(value: T, ms = 220): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

async function postJson<T>(path: string, body?: unknown) {
  return fetchApi<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
    requireAuth: true,
  });
}

async function getJson<T>(path: string) {
  return fetchApi<T>(path, { method: "GET", requireAuth: true });
}

export const marketplaceService = {
  createOrder: async (payload: CreateMarketplaceOrderPayload) => {
    if (!MARKETPLACE_ORDER_API_ENABLED) {
      return wait(asOrder(createMockMarketplaceOrder(payload), "Pesanan dibuat."));
    }

    let lastError: unknown;
    for (const path of ORDER_CREATE_PATHS) {
      try {
        const raw = await postJson<unknown>(path, payload);
        return marketplaceOrderResponseSchema.parse(raw);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("Gagal membuat pesanan.");
  },

  getOrder: async (orderId: string) => {
    if (!MARKETPLACE_ORDER_API_ENABLED) {
      const order = getMockMarketplaceOrder(orderId);
      if (!order) {
        return wait(asOrder(null, "Pesanan tidak ditemukan."));
      }
      return wait(asOrder(order));
    }

    let lastError: unknown;
    for (const path of ORDER_DETAIL_PATHS(orderId)) {
      try {
        const raw = await getJson<unknown>(path);
        return marketplaceOrderResponseSchema.parse(raw);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("Gagal memuat pesanan.");
  },

  cancelOrder: async (orderId: string) => {
    if (!MARKETPLACE_ORDER_API_ENABLED) {
      const order = cancelMockMarketplaceOrder(orderId);
      if (!order) {
        return wait(asOrder(null, "Pesanan tidak ditemukan."));
      }
      return wait(asOrder(order, "Pesanan dibatalkan."));
    }

    let lastError: unknown;
    for (const path of ORDER_CANCEL_PATHS(orderId)) {
      try {
        const raw = await postJson<unknown>(path);
        return marketplaceOrderResponseSchema.parse(raw);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("Gagal membatalkan pesanan.");
  },
};
