import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { paymentsService } from "./payments.service";
import type { ConfirmPaymentPayload, StudentPayments } from "./payments.schemas";

export const paymentQueryKeys = {
  all: ["payments"] as const,
  mine: ["payments", "mine"] as const,
};

const EMPTY_PAYMENTS: StudentPayments = {
  pending: [],
  history: [],
  methods: [],
};

export function useStudentPayments() {
  return useQuery({
    queryKey: paymentQueryKeys.mine,
    queryFn: async () => {
      const response = await paymentsService.listMine();
      return response.data ?? EMPTY_PAYMENTS;
    },
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 5_000,
    refetchIntervalInBackground: false,
  });
}

export function useConfirmPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      billId,
      payload,
    }: {
      billId: string;
      payload: ConfirmPaymentPayload;
    }) => {
      return paymentsService.confirm(billId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKeys.all });
    },
  });
}
