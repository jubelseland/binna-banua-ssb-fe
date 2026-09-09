import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isWaitingOrder } from "./marketplace.catalog";
import { marketplaceService } from "./marketplace.service";
import type { CreateMarketplaceOrderPayload } from "./marketplace.schemas";

export const marketplaceQueryKeys = {
  all: ["marketplace"] as const,
  orders: ["marketplace", "orders"] as const,
  order: (id: string) => ["marketplace", "orders", id] as const,
};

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
      queryClient.setQueryData(
        marketplaceQueryKeys.order(orderId),
        response.data ?? null,
      );
    },
  });
}
