"use client";

import { create } from "zustand";
import { DEFAULT_FILTERS, type CohortFilters } from "@/lib/analytics";
import { PATIENTS } from "@/lib/data/patients";
import type { Patient } from "@/lib/types";

export type ViewId =
  | "dashboard"
  | "patients"
  | "analysis"
  | "pipeline"
  | "toolkit";

export type ToolkitTab = "estimator" | "reports" | "docs";

interface AppState {
  view: ViewId;
  toolkitTab: ToolkitTab;
  patients: Patient[];
  filters: CohortFilters;
  search: string;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  setView: (view: ViewId) => void;
  setToolkitTab: (tab: ToolkitTab) => void;
  setSearch: (search: string) => void;
  setFilter: <K extends keyof CohortFilters>(
    key: K,
    value: CohortFilters[K]
  ) => void;
  resetFilters: () => void;
  addPatients: (patients: Patient[]) => void;
  addPatient: (patient: Patient) => void;
  removePatient: (id: string) => Patient | undefined;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()((set) => ({
  view: "dashboard",
  toolkitTab: "estimator",
  patients: PATIENTS,
  filters: { ...DEFAULT_FILTERS },
  search: "",
  sidebarCollapsed: false,
  mobileNavOpen: false,
  setView: (view) => set({ view, mobileNavOpen: false }),
  setToolkitTab: (toolkitTab) => set({ toolkitTab }),
  setSearch: (search) => set({ search }),
  setFilter: (key, value) =>
    set((state) => ({ filters: { ...state.filters, [key]: value } })),
  resetFilters: () => set({ filters: { ...DEFAULT_FILTERS } }),
  addPatients: (incoming) =>
    set((state) => ({ patients: [...state.patients, ...incoming] })),
  addPatient: (patient) =>
    set((state) => ({ patients: [...state.patients, patient] })),
  removePatient: (id) => {
    let removed: Patient | undefined;
    set((state) => {
      const target = state.patients.find((p) => p.id === id);
      if (target) removed = target;
      return { patients: state.patients.filter((p) => p.id !== id) };
    });
    return removed;
  },
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
}));

