import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { injuriesService } from "./injuries.service";
import type {
  InjuryStatus,
  RecommendInjuryPayload,
  SubmitInjuryPayload,
} from "./injuries.schemas";

export const injuryQueryKeys = {
  all: ["injuries"] as const,
  mine: (studentId: string) => ["injuries", "mine", studentId] as const,
  detail: (injuryId: string) => ["injuries", "detail", injuryId] as const,
  coach: ["injuries", "coach"] as const,
};

export function useStudentInjuries(sessionId?: string) {
  const cacheScope = sessionId || "current";
  return useQuery({
    queryKey: injuryQueryKeys.mine(cacheScope),
    queryFn: async () => {
      const response = await injuriesService.listMine();
      return response.data ?? [];
    },
  });
}

export function useStudentInjury(injuryId?: string) {
  const cacheId = injuryId ?? "";

  return useQuery({
    queryKey: injuryQueryKeys.detail(cacheId),
    queryFn: async () => {
      const response = await injuriesService.getMineById(cacheId);
      return response.data ?? null;
    },
    enabled: Boolean(injuryId),
  });
}

export function useCoachInjuries() {
  return useQuery({
    queryKey: injuryQueryKeys.coach,
    queryFn: async () => {
      const response = await injuriesService.listCoach();
      return response.data ?? [];
    },
  });
}

export function useCoachInjuryDetail(id?: string | number | null) {
  return useQuery({
    queryKey: ["injuries", "detail", id],
    queryFn: async () => {
      if (!id) return null;
      const response = await injuriesService.getDetail(id);
      return response.data ?? null;
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

export function useCreateInjury() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: SubmitInjuryPayload) => {
      return injuriesService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: injuryQueryKeys.all });
    },
  });
}

export function useRecommendInjury() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: RecommendInjuryPayload;
    }) => {
      return injuriesService.recommend(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: injuryQueryKeys.all });
    },
  });
}

export function useApproveInjury() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (args: string | number | { id: string | number; note?: string }) => {
      const id = typeof args === "object" ? args.id : args;
      const note = typeof args === "object" ? args.note : undefined;
      return injuriesService.approve(id, { note });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: injuryQueryKeys.all });
    },
  });
}

export function useRejectInjury() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (args: string | number | { id: string | number; reason?: string; note?: string }) => {
      const id = typeof args === "object" ? args.id : args;
      const reason = typeof args === "object" ? (args.reason || args.note) : undefined;
      return injuriesService.reject(id, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: injuryQueryKeys.all });
    },
  });
}

export function useUpdateInjuryStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: InjuryStatus }) => {
      return injuriesService.updateStatus(id, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: injuryQueryKeys.all });
    },
  });
}
