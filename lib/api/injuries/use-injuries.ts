import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { injuriesService } from "./injuries.service";
import type {
  CreateInjuryPayload,
  InjuryStatus,
  RecommendInjuryPayload,
} from "./injuries.schemas";

export const injuryQueryKeys = {
  all: ["injuries"] as const,
  mine: (studentId: string) => ["injuries", "mine", studentId] as const,
  coach: ["injuries", "coach"] as const,
};

export function useStudentInjuries(studentId?: string) {
  const id = studentId || "siswa-local";

  return useQuery({
    queryKey: injuryQueryKeys.mine(id),
    queryFn: async () => {
      const response = await injuriesService.listMine(id);
      return response.data ?? [];
    },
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

export function useCreateInjury() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateInjuryPayload) => {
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
