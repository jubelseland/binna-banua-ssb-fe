"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { logoutRequest, meRequest } from "@/lib/auth/api";
import { removeFCMTokenOnLogout } from "@/lib/push-notifications";
import { tokenStore } from "@/lib/auth/token";
import { usePwaUserStore } from "@/store/pwa-user-store";

export function useMe() {
  const isAuthenticated = usePwaUserStore((state) => state.isAuthenticated);
  const setSession = usePwaUserStore((state) => state.setSession);

  return useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const user = await meRequest();
      const token = tokenStore.get();
      if (token) setSession(user, token);
      return user;
    },
    enabled: isAuthenticated && Boolean(tokenStore.get()),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLogout() {
  const router = useRouter();
  const params = useParams<{ domain?: string }>();
  const queryClient = useQueryClient();
  const clearSession = usePwaUserStore((state) => state.clearSession);
  const user = usePwaUserStore((state) => state.user);

  return async () => {
    await logoutRequest();
    removeFCMTokenOnLogout();
    clearSession();
    queryClient.removeQueries({ queryKey: ["auth"] });
    const domain = params.domain ?? user?.schoolDomain ?? "binna-banua";
    router.replace(`/${domain}/auth`);
  };
}
