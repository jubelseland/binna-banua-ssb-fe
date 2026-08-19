"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { loginRequest, homePathForUser } from "@/lib/auth/api";
import { loginInputSchema, type LoginInput } from "@/lib/auth/schemas";
import { usePwaUserStore } from "@/store/pwa-user-store";

export function useLogin() {
  const router = useRouter();
  const params = useParams<{ domain?: string }>();
  const queryClient = useQueryClient();
  const setSession = usePwaUserStore((state) => state.setSession);

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const parsed = loginInputSchema.parse(input);
      return loginRequest(parsed);
    },
    onSuccess: ({ user, token }) => {
      setSession(user, token);
      queryClient.setQueryData(["auth", "me"], user);
      const domain = params.domain ?? user.schoolDomain ?? "binna-banua";
      router.replace(homePathForUser(domain, user));
    },
  });
}
