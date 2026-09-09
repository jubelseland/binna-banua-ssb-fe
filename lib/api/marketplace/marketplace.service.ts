import { fetchApi } from "@/lib/api/core/api";
import { getApiBaseUrl } from "@/lib/auth/config";
import { tokenStore } from "@/lib/auth/token";
import {
  rememberMarketplaceMediaFromProduct,
  resolveMarketplaceMediaUrl,
} from "./marketplace.catalog";
import {
  cancelMockMarketplaceOrder,
  createMockMarketplaceOrder,
  getMockMarketplaceCategories,
  getMockMarketplaceOrder,
  getMockMarketplaceProduct,
  getMockMarketplaceProducts,
} from "./marketplace.mock";
import {
  marketplaceCategoryListResponseSchema,
  marketplaceOrderListResponseSchema,
  marketplaceOrderResponseSchema,
  marketplaceProductDetailResponseSchema,
  marketplaceProductListResponseSchema,
  type CreateMarketplaceOrderPayload,
  type MarketplaceCategoryListResponse,
  type MarketplaceOrderListResponse,
  type MarketplaceOrderResponse,
  type MarketplaceProductDetailResponse,
  type MarketplaceProductListParams,
  type MarketplaceProductListResponse,
} from "./marketplace.schemas";

/**
 * Live contract (Bruno 90-Shared PWA / 03-Marketplace):
 *   GET  /api/v1/pwa/marketplace/categories
 *   GET  /api/v1/pwa/marketplace/products
 *   GET  /api/v1/pwa/marketplace/products/:id
 *   POST /api/v1/pwa/marketplace/orders
 *   GET  /api/v1/pwa/marketplace/orders
 *   GET  /api/v1/pwa/marketplace/orders/:id
 *   POST /api/v1/pwa/marketplace/orders/:id/cancel
 */
const MARKETPLACE_CATALOG_API_ENABLED = true;
const MARKETPLACE_ORDER_API_ENABLED = true;

const CATEGORY_PATHS = [
  "/api/v1/pwa/marketplace/categories",
  "/pwa/marketplace/categories",
];

const PRODUCT_LIST_PATHS = [
  "/api/v1/pwa/marketplace/products",
  "/pwa/marketplace/products",
];

const PRODUCT_DETAIL_PATHS = (productId: string) => [
  `/api/v1/pwa/marketplace/products/${productId}`,
  `/pwa/marketplace/products/${productId}`,
];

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

function asCategories(
  data: MarketplaceCategoryListResponse["data"],
  message = "Berhasil",
): MarketplaceCategoryListResponse {
  return { success: true, message, data: data ?? [] };
}

function asProducts(
  data: MarketplaceProductListResponse["data"],
  message = "Berhasil",
): MarketplaceProductListResponse {
  return { success: true, message, data: data ?? [] };
}

function asProduct(
  data: MarketplaceProductDetailResponse["data"],
  message = "Berhasil",
): MarketplaceProductDetailResponse {
  return { success: true, message, data: data ?? null };
}

function wait<T>(value: T, ms = 220): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

function productsQuery(params?: MarketplaceProductListParams) {
  const search = new URLSearchParams();
  if (params?.q?.trim()) search.set("q", params.q.trim());
  if (params?.categoryId) search.set("category_id", params.categoryId);
  const query = search.toString();
  return query ? `?${query}` : "";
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

async function getFirst<T>(paths: string[], parse: (raw: unknown) => T) {
  let lastError: unknown;
  for (const path of paths) {
    try {
      const raw = await getJson<unknown>(path);
      return parse(raw);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Gagal memuat data marketplace.");
}

function imageCandidates(path: string) {
  const publicUrl = resolveMarketplaceMediaUrl(path);
  const trimmed = path.replace(/^\/+/, "");
  const encoded = encodeURIComponent(trimmed);
  const base = getApiBaseUrl();
  const urls: string[] = [];
  if (publicUrl.startsWith("http://") || publicUrl.startsWith("https://")) {
    urls.push(publicUrl);
  }
  if (typeof window !== "undefined") {
    urls.push(`${window.location.origin}/api/pwa-media?path=${encoded}`);
  }
  urls.push(`${base}/storage/${trimmed}`, `${base}/${trimmed}`);
  return [...new Set(urls)];
}

async function fetchAsImage(url: string) {
  const token = tokenStore.get();
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "image/*,application/octet-stream,*/*",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) return null;
  const type = response.headers.get("content-type") || "";
  if (type.includes("application/json") || type.includes("text/html")) return null;
  const blob = await response.blob();
  if (blob.size < 64) return null;
  if (type.startsWith("image/") || blob.type.startsWith("image/") || type.includes("octet-stream")) {
    return URL.createObjectURL(blob);
  }
  return null;
}

export const marketplaceService = {
  listCategories: async () => {
    if (!MARKETPLACE_CATALOG_API_ENABLED) {
      return wait(asCategories(getMockMarketplaceCategories()));
    }
    return getFirst(CATEGORY_PATHS, (raw) => marketplaceCategoryListResponseSchema.parse(raw));
  },

  listProducts: async (params?: MarketplaceProductListParams) => {
    if (!MARKETPLACE_CATALOG_API_ENABLED) {
      return wait(asProducts(getMockMarketplaceProducts(params)));
    }
    const query = productsQuery(params);
    return getFirst(
      PRODUCT_LIST_PATHS.map((path) => `${path}${query}`),
      (raw) => {
        const parsed = marketplaceProductListResponseSchema.parse(raw);
        for (const product of parsed.data ?? []) {
          rememberMarketplaceMediaFromProduct(product);
        }
        return parsed;
      },
    );
  },

  getProduct: async (productId: string) => {
    if (!MARKETPLACE_CATALOG_API_ENABLED) {
      return wait(asProduct(getMockMarketplaceProduct(productId)));
    }
    return getFirst(PRODUCT_DETAIL_PATHS(productId), (raw) => {
      const parsed = marketplaceProductDetailResponseSchema.parse(raw);
      rememberMarketplaceMediaFromProduct(parsed.data);
      return parsed;
    });
  },

  loadProductImage: async (path: string) => {
    const trimmed = path.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
      return trimmed;
    }

    for (const url of imageCandidates(trimmed)) {
      try {
        const imageUrl = await fetchAsImage(url);
        if (imageUrl) return imageUrl;
      } catch {
        // try next candidate
      }
    }

    const publicUrl = resolveMarketplaceMediaUrl(trimmed);
    return publicUrl.startsWith("http://") || publicUrl.startsWith("https://") ? publicUrl : null;
  },

  listOrders: async () => {
    if (!MARKETPLACE_ORDER_API_ENABLED) {
      return wait({
        success: true,
        message: "Berhasil",
        data: [],
        meta: null,
      } satisfies MarketplaceOrderListResponse);
    }

    let lastError: unknown;
    for (const path of ORDER_CREATE_PATHS) {
      try {
        const raw = await getJson<unknown>(path);
        return marketplaceOrderListResponseSchema.parse(raw);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("Gagal memuat riwayat pesanan.");
  },

  createOrder: async (payload: CreateMarketplaceOrderPayload) => {
    const body = {
      items: payload.items.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        ...(item.variant_id ? { variant_id: item.variant_id } : {}),
        ...(item.variant_size_id ? { variant_size_id: item.variant_size_id } : {}),
      })),
    };

    if (!MARKETPLACE_ORDER_API_ENABLED) {
      return wait(asOrder(createMockMarketplaceOrder(payload), "Pesanan dibuat."));
    }

    let lastError: unknown;
    for (const path of ORDER_CREATE_PATHS) {
      try {
        const raw = await postJson<unknown>(path, body);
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
