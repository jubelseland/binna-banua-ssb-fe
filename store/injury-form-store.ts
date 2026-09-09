import { create } from "zustand";
import { todayIsoDate } from "@/lib/api/injuries/injuries.catalog";
import type {
  InjuryCategoryValue,
  InjurySeverity,
} from "@/lib/api/injuries/injuries.schemas";

type InjuryFormField = "category" | "detail";
type InjuryFormErrors = Partial<Record<InjuryFormField, string>>;

interface InjuryFormStore {
  view: "list" | "form";
  category: InjuryCategoryValue | "";
  occurredOn: string;
  severity: InjurySeverity;
  detail: string;
  errors: InjuryFormErrors;
  openForm: () => void;
  closeForm: () => void;
  setCategory: (category: InjuryCategoryValue) => void;
  setOccurredOn: (occurredOn: string) => void;
  setSeverity: (severity: InjurySeverity) => void;
  setDetail: (detail: string) => void;
  setErrors: (errors: InjuryFormErrors) => void;
  resetForm: () => void;
}

function createInitialForm() {
  return {
    category: "" as const,
    occurredOn: todayIsoDate(),
    severity: "sedang" as InjurySeverity,
    detail: "",
    errors: {},
  };
}

export const useInjuryFormStore = create<InjuryFormStore>((set) => ({
  view: "list",
  ...createInitialForm(),
  openForm: () => set({ view: "form", errors: {} }),
  closeForm: () => set({ view: "list", ...createInitialForm() }),
  setCategory: (category) =>
    set((state) => ({
      category,
      errors: { ...state.errors, category: undefined },
    })),
  setOccurredOn: (occurredOn) => set({ occurredOn }),
  setSeverity: (severity) => set({ severity }),
  setDetail: (detail) =>
    set((state) => ({
      detail,
      errors: { ...state.errors, detail: undefined },
    })),
  setErrors: (errors) => set({ errors }),
  resetForm: () => set(createInitialForm()),
}));
