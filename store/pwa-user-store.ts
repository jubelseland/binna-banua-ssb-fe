import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { PwaUser } from "@/lib/types";

interface PwaUserState {
  user: PwaUser | null;
  isAuthenticated: boolean;
  login: (userData: PwaUser) => void;
  logout: () => void;
}

// Data dummy awal agar langsung siap tes UI ekivalen dengan gambar referensi
const defaultUser: PwaUser = {
  id: "ssb-player-123",
  name: "Imanda",
  email: "meimei@binnabanua.id",
  role: "student",
  avatar: "/agim.png",
  badge: "Premium",
  schoolDomain: "binna-banua",
  token: "dummy-jwt-token-777",
};

export const usePwaUserStore = create<PwaUserState>()(
  persist(
    (set) => ({
      user: defaultUser,
      isAuthenticated: true,
      login: (userData) => set({ user: userData, isAuthenticated: true }),
      logout: () => set({ user: null, isAuthenticated: false }),
    }),
    {
      name: "pwa-user-storage", // Key persisten localStorage wajib dari referensi
      storage: createJSONStorage(() => localStorage),
    }
  )
);
