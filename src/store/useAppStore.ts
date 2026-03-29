import { create } from 'zustand';
import type { HiringCategory, Company } from '@/types';

interface AppState {
  activeFilters: HiringCategory[];
  selectedStartup: Company | null;
  toggleFilter: (category: HiringCategory) => void;
  selectStartup: (startup: Company | null) => void;
  clearFilters: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeFilters: [],
  selectedStartup: null,

  toggleFilter: (category) =>
    set((state) => ({
      activeFilters: state.activeFilters.includes(category)
        ? state.activeFilters.filter((f) => f !== category)
        : [...state.activeFilters, category],
    })),

  selectStartup: (startup) => set({ selectedStartup: startup }),

  clearFilters: () => set({ activeFilters: [] }),
}));
