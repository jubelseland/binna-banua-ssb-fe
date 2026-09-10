import { create } from "zustand";

interface ReportUiState {
  selectedReportId: string | null;
  openReportDetail: (reportId: string) => void;
  closeReportDetail: () => void;
}

export const useReportUiStore = create<ReportUiState>((set) => ({
  selectedReportId: null,
  openReportDetail: (reportId) => set({ selectedReportId: reportId }),
  closeReportDetail: () => set({ selectedReportId: null }),
}));

