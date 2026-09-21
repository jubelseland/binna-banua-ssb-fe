"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  deletePasskeyRequest,
  listPasskeysRequest,
  passkeyLoginOptionsRequest,
  passkeyLoginRequest,
  passkeyRegisterOptionsRequest,
  passkeyRegisterRequest,
} from "@/lib/api/auth/passkeys.handlers";
import { homePathForUser } from "@/lib/api/auth/auth.handlers";
import {
  createPlatformPasskey,
  deviceLabel,
  getPlatformPasskey,
  toAssertionCredential,
} from "@/lib/auth/webauthn";
import {
  loginIdentifier,
  lastPasskeyAccount,
  usePasskeyDeviceStore,
  type PasskeyAccount,
} from "@/store/passkey-device-store";
import { usePwaUserStore } from "@/store/pwa-user-store";

const PASSKEYS_QUERY = ["auth", "passkeys"] as const;

export function usePasskeys(enabled: boolean) {
  return useQuery({
    queryKey: PASSKEYS_QUERY,
    queryFn: listPasskeysRequest,
    enabled,
    retry: false,
    staleTime: 30_000,
  });
}

export function useRegisterPasskey() {
  const queryClient = useQueryClient();
  const user = usePwaUserStore((state) => state.user);
  const markEnrolled = usePasskeyDeviceStore((state) => state.markEnrolled);

  return useMutation({
    mutationFn: async () => {
      const options = await passkeyRegisterOptionsRequest();
      const credential = await createPlatformPasskey(options);
      const saved = await passkeyRegisterRequest(credential, deviceLabel());
      return { credential, saved };
    },
    onSuccess: ({ credential }) => {
      markEnrolled({
        userId: user?.id || "local",
        credentialId: String(credential.id),
        loginHint: loginIdentifier(user),
      });
      void queryClient.invalidateQueries({ queryKey: PASSKEYS_QUERY });
    },
  });
}

export function useDeletePasskey() {
  const queryClient = useQueryClient();
  const clearCredential = usePasskeyDeviceStore((state) => state.clearCredential);

  return useMutation({
    mutationFn: deletePasskeyRequest,
    onSuccess: (_data, id) => {
      clearCredential(id);
      void queryClient.invalidateQueries({ queryKey: PASSKEYS_QUERY });
    },
  });
}

export function usePasskeyLogin() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setSession = usePwaUserStore((state) => state.setSession);
  const markEnrolled = usePasskeyDeviceStore((state) => state.markEnrolled);

  return useMutation({
    mutationFn: async (account?: Pick<PasskeyAccount, "loginHint" | "credentialId">) => {
      const last = lastPasskeyAccount();
      const loginHint = account?.loginHint ?? last?.loginHint ?? undefined;
      const credentialId = account?.credentialId ?? last?.credentialId ?? null;
      const options = await passkeyLoginOptionsRequest(loginHint);
      const credential = await getPlatformPasskey(options, credentialId);
      const session = await passkeyLoginRequest(
        toAssertionCredential(credential),
      );
      return { session, credential };
    },
    onSuccess: ({ session, credential }) => {
      queryClient.clear();
      setSession(session.user, session.token);
      queryClient.setQueryData(["auth", "me"], session.user);
      markEnrolled({
        userId: session.user.id,
        credentialId: String(credential.id),
        loginHint: loginIdentifier(session.user),
      });
      router.push(homePathForUser(session.user));
    },
  });
}
