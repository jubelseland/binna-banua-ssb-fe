import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type PasskeyAccount = {
  userId: string;
  credentialId: string;
  loginHint: string | null;
};

interface PasskeyDeviceState {
  accounts: PasskeyAccount[];
  lastUserId: string | null;
  pendingHint: string | null;
  rememberLogin: (input: { userId: string; loginHint: string }) => void;
  markEnrolled: (input: {
    userId: string;
    credentialId: string;
    loginHint?: string | null;
  }) => void;
  clearCredential: (credentialId?: string) => void;
  clearAll: () => void;
}

type PersistedPasskeyV0 = {
  userId?: string | null;
  credentialId?: string | null;
  loginHint?: string | null;
};

export function loginIdentifier(
  user?: { username?: string | null; email?: string | null } | null,
  typed?: string | null,
): string | null {
  for (const value of [typed, user?.username, user?.email]) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed;
  }
  return null;
}

function upsertAccount(
  accounts: PasskeyAccount[],
  next: PasskeyAccount,
): PasskeyAccount[] {
  const index = accounts.findIndex((item) => item.userId === next.userId);
  if (index < 0) return [...accounts, next];
  const copy = [...accounts];
  copy[index] = {
    ...copy[index],
    ...next,
    loginHint: next.loginHint || copy[index].loginHint,
  };
  return copy;
}

export const usePasskeyDeviceStore = create<PasskeyDeviceState>()(
  persist(
    (set, get) => ({
      accounts: [],
      lastUserId: null,
      pendingHint: null,
      rememberLogin: ({ userId, loginHint }) => {
        const trimmed = loginHint.trim();
        if (!trimmed || !userId) return;
        const accounts = get().accounts.map((item) =>
          item.userId === userId ? { ...item, loginHint: trimmed } : item,
        );
        set({
          accounts,
          lastUserId: userId,
          pendingHint: trimmed,
        });
      },
      markEnrolled: ({ userId, credentialId, loginHint }) => {
        const current = get();
        const owned = current.accounts.find((item) => item.userId === userId);
        const hint =
          owned?.loginHint ||
          current.pendingHint ||
          loginHint?.trim() ||
          null;
        set({
          accounts: upsertAccount(current.accounts, {
            userId,
            credentialId,
            loginHint: hint,
          }),
          lastUserId: userId,
          pendingHint: hint,
        });
      },
      clearCredential: (credentialId) => {
        const current = get();
        const accounts = current.accounts.filter((item) => {
          if (!credentialId) return item.userId !== current.lastUserId;
          return item.credentialId !== credentialId && item.userId !== credentialId;
        });
        const last =
          accounts.find((item) => item.userId === current.lastUserId) ??
          accounts[0] ??
          null;
        set({
          accounts,
          lastUserId: last?.userId ?? null,
          pendingHint: last?.loginHint ?? null,
        });
      },
      clearAll: () =>
        set({ accounts: [], lastUserId: null, pendingHint: null }),
    }),
    {
      name: "bb.passkey-device",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        accounts: state.accounts,
        lastUserId: state.lastUserId,
        pendingHint: state.pendingHint,
      }),
      migrate: (persisted, version) => {
        if (version >= 1) return persisted as PasskeyDeviceState;
        const old = (persisted || {}) as PersistedPasskeyV0;
        const accounts: PasskeyAccount[] =
          old.credentialId || old.userId
            ? [
                {
                  userId: old.userId || "local",
                  credentialId: old.credentialId || "",
                  loginHint: old.loginHint || null,
                },
              ]
            : [];
        return {
          accounts: accounts.filter((item) => item.credentialId),
          lastUserId: old.userId || null,
          pendingHint: old.loginHint || null,
        };
      },
    },
  ),
);

export function lastPasskeyAccount(): PasskeyAccount | null {
  const { accounts, lastUserId } = usePasskeyDeviceStore.getState();
  return accounts.find((item) => item.userId === lastUserId) ?? accounts[0] ?? null;
}

export function hasLocalPasskey(): boolean {
  return usePasskeyDeviceStore.getState().accounts.some((item) => item.credentialId);
}
