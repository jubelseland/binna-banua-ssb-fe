import { create } from "zustand";

interface HomeUiState {
  activeBannerIndex: number;
  setActiveBannerIndex: (index: number) => void;
  nextBanner: (total: number) => void;
  previousBanner: (total: number) => void;
  resetBanner: () => void;
}

export const useHomeUiStore = create<HomeUiState>((set) => ({
  activeBannerIndex: 0,
  setActiveBannerIndex: (index) => set({ activeBannerIndex: Math.max(0, index) }),
  nextBanner: (total) =>
    set((state) => ({
      activeBannerIndex: total > 0 ? (state.activeBannerIndex + 1) % total : 0,
    })),
  previousBanner: (total) =>
    set((state) => ({
      activeBannerIndex:
        total > 0 ? (state.activeBannerIndex - 1 + total) % total : 0,
    })),
  resetBanner: () => set({ activeBannerIndex: 0 }),
}));
