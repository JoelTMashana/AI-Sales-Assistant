import { create } from "zustand";

interface AppState {
  results: any[];
  setResults: (results: any[]) => void;
}

export const useAppStore = create<AppState>((set) => ({
  results: [],
  setResults: (results) => {
    console.log('Results before setting: ', results);
    return set({ results })
  },
}));
