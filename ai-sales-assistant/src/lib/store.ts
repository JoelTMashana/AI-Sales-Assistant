import { create } from "zustand";

type Mode = "shop" | "recreate" | "occasion" | "try-on";

type Message = {
  message: string;
  sentTime: string;
  sender: string;
  direction: "incoming" | "outgoing";
  position: "single" | "first" | "last" | "normal";
  hidden?: boolean;
};

type ToastType = "error" | "success" | "info";

type ToastState = {
  type: ToastType;
  message: string;
} | null;


interface AppState {
  results: any[];
  setResults: (results: any[]) => void;

  visibleResults: any[];
  setVisibleResults: (results: any[]) => void;

  incomingResults: any[];
  setIncomingResults: (results: any[]) => void;

  query: string;
  setQuery: (query: string) => void;

  messages: Message[];
  setMessages: (next: Message[] | ((prev: Message[]) => Message[])) => void;

  isTransitioning: boolean;
  setIsTransitioning: (v: boolean) => void;

  isLoading: boolean;
  setIsLoading: (v: boolean) => void;

  isTyping: boolean;
  setIsTyping: (v: boolean) => void;

  mode: Mode;
  setMode: (m: Mode) => void;
  
  userImage: File | null;
  setUserImage: (file: File | null) => void;

  tryOnImage: Blob | null;
  setTryOnImage: (blob: Blob | null) => void;

  toast: ToastState;
  setToast: (toast: ToastState) => void;

  isTryingOn: boolean;
  setIsTryingOn: (v: boolean) => void;
}



export const useAppStore = create<AppState>((set) => ({
  results: [],
  setResults: (results) => set({ results }),

  visibleResults: [],
  setVisibleResults: (visibleResults) => set({ visibleResults }),

  incomingResults: [],
  setIncomingResults: (incomingResults) => set({ incomingResults }),

  query: "",
  setQuery: (query) => set({ query }),

  messages: [],
  setMessages: (next) =>
    set((state) => ({
      messages:
        typeof next === "function"
          ? (next as (p: Message[]) => Message[])(state.messages)
          : next,
    })),

  isTransitioning: false,
  setIsTransitioning: (v) => set({ isTransitioning: v }),

  isLoading: true,
  setIsLoading: (v) => set({ isLoading: v }),

  isTyping: false,
  setIsTyping: (v) => set({ isTyping: v }),

  mode: "shop",
  setMode: (m) => set({ mode: m }),

  userImage: null,
  setUserImage: (file) => set({ userImage: file }),

  tryOnImage: null,
  setTryOnImage: (blob) => set({ tryOnImage: blob }),

  toast: null,
  setToast: (toast) => set({ toast }),

  isTryingOn: false,
  setIsTryingOn: (v) => set({ isTryingOn: v }),
}));
