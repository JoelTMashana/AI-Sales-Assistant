// components/toast.tsx
"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";

export function Toast() {
   const toast = useAppStore((state) => state.toast);
  const setToast = useAppStore((state) => state.setToast)

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast, setToast]);

  if (!toast) return null;

  const base =
    "fixed bottom-16 left-4 px-4 py-3 rounded-lg shadow-lg text-sm z-50";
  const color =
    toast.type === "error"
      ? "bg-red-600 text-white"
      : toast.type === "success"
      ? "bg-emerald-600 text-white"
      : "bg-slate-800 text-white";

  return (
    <div className={`${base} ${color}`}>
      {toast.message}
    </div>
  );
}
