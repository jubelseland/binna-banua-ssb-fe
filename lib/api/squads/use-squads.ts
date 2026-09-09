import { useQuery } from "@tanstack/react-query";
import { squadsService } from "./squads.service";

export const squadQueryKeys = {
  all: ["squads"] as const,
  students: (squadId: string) => ["squads", "students", squadId] as const,
};

export function useSquadStudents(squadId?: string | null) {
  return useQuery({
    queryKey: squadQueryKeys.students(squadId || "none"),
    enabled: Boolean(squadId),
    queryFn: async () => {
      if (!squadId) return [];
      const response = await squadsService.listStudents(squadId);
      return response.data ?? [];
    },
  });
}
