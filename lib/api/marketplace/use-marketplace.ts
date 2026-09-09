import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isWaitingOrder, resolveMarketplaceMediaUrl } from "./marketplace.catalog";
import { marketplaceService } from "./marketplace.service";
import type {
  CreateMarketplaceOrderPayload,
  MarketplaceProduct,
  MarketplaceProductListParams,
} from "./marketplace.schemas";

export const marketplaceQueryKeys = {
  all: ["marketplace"] as const,
  catalog: ["marketplace", "catalog"] as const,
  categories: ["marketplace", "categories"] as const,
  products: (params?: MarketplaceProductListParams) =>
    ["marketplace", "products", params?.q ?? "", params?.categoryId ?? ""] as const,
  product: (id: string) => ["marketplace", "products", "detail", id] as const,
  image: (path: string) => ["marketplace", "image", path] as const,
  orders: ["marketplace", "orders"] as const,
  order: (id: string) => ["marketplace", "orders", id] as const,
};

export function useMarketplaceCategories() {
  return useQuery({
    queryKey: marketplaceQueryKeys.categories,
    queryFn: async () => {
      const response = await marketplaceService.listCategories();
      return (response.data ?? []).filter((item) => item.is_active !== false);
    },
  });
}

export function useMarketplaceProducts(params?: MarketplaceProductListParams) {
  return useQuery({
    queryKey: marketplaceQueryKeys.products(params),
    queryFn: async () => {
      const response = await marketplaceService.listProducts(params);
      return (response.data ?? []).filter((item) => item.is_active !== false);
    },
  });
}

export function useMarketplaceProductImage(path?: string | null) {
  const resolved = resolveMarketplaceMediaUrl(path) || null;
  return useQuery({
    queryKey: marketplaceQueryKeys.image(resolved || "none"),
    enabled: Boolean(resolved),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      if (!resolved) return null;
      return marketplaceService.loadProductImage(resolved);
    },
  });
}

export function useMarketplaceProduct(productId?: string | null) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: marketplaceQueryKeys.product(productId || "none"),
    enabled: Boolean(productId),
    queryFn: async () => {
      if (!productId) return null;
      const response = await marketplaceService.getProduct(productId);
      return response.data ?? null;
    },
    placeholderData: () => {
      if (!productId) return undefined;
      const matches = queryClient.getQueriesData<MarketplaceProduct[]>({
        queryKey: ["marketplace", "products"],
      });
      for (const [, products] of matches) {
        if (!Array.isArray(products)) continue;
        const found = products.find((item) => item.id === productId);
        if (found) return found;
      }
      return undefined;
    },
  });
}

export function useMarketplaceOrders() {
  return useQuery({
    queryKey: marketplaceQueryKeys.orders,
    queryFn: async () => {
      const response = await marketplaceService.listOrders();
      return response.data ?? [];
    },
  });
}

export function useCreateMarketplaceOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateMarketplaceOrderPayload) => {
      return marketplaceService.createOrder(payload);
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.orders });
      if (response.data?.id) {
        queryClient.setQueryData(marketplaceQueryKeys.order(response.data.id), response.data);
      }
    },
  });
}

export function useMarketplaceOrder(orderId?: string | null) {
  return useQuery({
    queryKey: marketplaceQueryKeys.order(orderId || "none"),
    enabled: Boolean(orderId),
    refetchInterval: (query) => (isWaitingOrder(query.state.data) ? 8000 : false),
    refetchIntervalInBackground: true,
    queryFn: async () => {
      if (!orderId) return null;
      const response = await marketplaceService.getOrder(orderId);
      return response.data ?? null;
    },
  });
}

export function useCancelMarketplaceOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      return marketplaceService.cancelOrder(orderId);
    },
    onSuccess: (response, orderId) => {
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.orders });
      queryClient.setQueryData(marketplaceQueryKeys.order(orderId), response.data ?? null);
    },
  });
}
