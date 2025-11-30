"use client";

import { useState, useRef, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { ChevronDown, Check } from "lucide-react";

type Mode = "shop" | "recreate" | "occasion" | "try-on";

type ModeSwitcherProps = {
  mode: Mode;
  setMode: (mode: Mode) => void;
};

const MODE_LABELS: Record<Mode, string> = {
  shop: "Shop",
  recreate: "Recreate",
  occasion: "Occasion",
  "try-on": "Try On",
};

export const ModeSwitcher = ({ mode, setMode }: ModeSwitcherProps) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const isTryingOn = useAppStore((s) => s.isTryingOn);
  const setToast = useAppStore((s) => s.setToast);

  // Close on click outside
  useEffect(() => {
    if (!open) return;

    const handler = (e: MouseEvent) => {
      if (!wrapperRef.current) return;
      if (wrapperRef.current.contains(e.target as Node)) return;
      setOpen(false);
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleSelect = (nextMode: Mode) => {
    if (isTryingOn) {
      setToast({
        type: "info",
        message: "Please wait for the try-on to finish before changing mode.",
      });
      return;
    }
    setMode(nextMode);
    setOpen(false);
  };

  return (
    <div
      ref={wrapperRef}
      className="fixed top-4 left-4 z-[2147483647] mt-12 ml-8"
    >
      {/* Pill trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="
          inline-flex items-center gap-1
          rounded-full border border-white
          bg-white/90 px-3 py-1.5
          text-[11px] font-medium text-neutral-800
          shadow-sm
          hover:bg-white
          focus:outline-none focus:ring-2 focus:ring-neutral-300
        "
      >
        <span className="truncate max-w-[120px]">
          {MODE_LABELS[mode]}
        </span>
        <ChevronDown className="w-3 h-3 text-neutral-500" />
      </button>

      {/* Dropdown card */}
      {open && (
        <div
          className="
            mt-2 w-52
            rounded-2xl border border-neutral-200
            bg-white shadow-lg
            text-[11px] text-neutral-800
            overflow-hidden
          "
        >
          <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-wide text-neutral-400">
            Mode
          </div>

          {(["shop", "recreate", "occasion", "try-on"] as Mode[]).map((m) => {
          const isActive = m === mode;
          return (
            <button
              key={m}
              type="button"
              onClick={() => handleSelect(m)}
              className={`
                flex w-full items-center justify-between
                px-3 py-2
                text-left
                hover:bg-neutral-100
                ${isActive ? "font-semibold" : ""}
              `}
            >
              <span>{MODE_LABELS[m]}</span>
              {isActive && <Check className="w-3 h-3 text-neutral-900" />}
            </button>
          );
        })}
        </div>
      )}
    </div>
  );
};
