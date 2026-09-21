import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface PasskeyDeviceState {
  userId: string | null;
  credentialId: string | null;
  loginHint: string | null;
  markEnrolled: (input: {
    userId: string;
    credentialId: string;
    loginHint?: string | null;
  }) => void;
  clearCredential: (credentialId?: string) => void;
  clearAll: () => void;
}

export const usePasskeyDeviceStore = create<PasskeyDeviceState>()(
  persist(
    (set, get) => ({
      userId: null,
      credentialId: null,
      loginHint: null,
      markEnrolled: ({ userId, credentialId, loginHint }) =>
        set({
          userId,
          credentialId,
          loginHint: loginHint ?? get().loginHint,
        }),
      clearCredential: (credentialId) => {
        if (credentialId && get().credentialId !== credentialId) return;
        set({ userId: null, credentialId: null, loginHint: get().loginHint });
      },
      clearAll: () => set({ userId: null, credentialId: null, loginHint: null }),
    }),
    {
      name: "bb.passkey-device",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

export function hasLocalPasskey(): boolean {
  return Boolean(usePasskeyDeviceStore.getState().credentialId);
}
