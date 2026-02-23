"use client";

import { useState, useRef, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { ChevronDown, Check } from "lucide-react";

type Mode = "search" | "try-on";

type ModeSwitcherProps = {
  mode: Mode;
  setMode: (mode: Mode) => void;
  placement?: "floating" | "inline";
  className?: string;
};

const MODE_LABELS: Record<Mode, string> = {
  search: "Search",
  "try-on": "Try On",
};

export const ModeSwitcher = ({
  mode,
  setMode,
  placement = "floating",
  className,
}: ModeSwitcherProps) => {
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


  const placementClass =
    placement === "inline"
      ? "relative z-30"
      : "absolute top-8 left-8 z-20";

  return (
    <div
      ref={wrapperRef}
      className={`${placementClass} ${className ?? ""}`.trim()}
    >
      {/* Pill trigger with halo + shimmer */}
      <div className="relative inline-block group">
        {/* Soft halo glow */}
        <div
          className="
            pointer-events-none
            absolute -inset-3
            rounded-full
            blur-md
            opacity-60
            group-hover:opacity-80
            transition-opacity
            bg-[radial-gradient(circle_at_center,rgba(255,111,216,0.55),rgba(115,86,255,0.0))]
          "
        />

        {/* Shimmer border ring */}
        <div
          className="
            pointer-events-none
            absolute -inset-[2px]
            rounded-full
            bg-[linear-gradient(120deg,#ff6fd8,#7356ff,#4fd1ff,#ff6fd8)]
            bg-[length:300%_300%]
            opacity-75
            animate-shimmer
            group-hover:opacity-100
            transition-opacity
          "
        />

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="
            relative z-10
            inline-flex items-center gap-1
            rounded-full border border-white
            bg-white/90 px-3 py-1.5
            text-[14px] font-medium text-neutral-800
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
      </div>

      {/* Dropdown card */}
      {open && (
        <div
          className="
            absolute left-0 top-full mt-2 w-52
            rounded-2xl border border-neutral-200
            bg-white shadow-lg shadow-black/5
            text-[11px] text-neutral-800
            overflow-hidden
            animate-dropdown
          "
        >
          {/* gradient accent bar */}
          <div className="h-[2px] w-full bg-[linear-gradient(120deg,#ff6fd8,#7356ff,#4fd1ff,#ff6fd8)]" />

          <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-wide text-neutral-400">
            Mode
          </div>
          <div className="h-px bg-neutral-100" />

          {(["search", "try-on"] as Mode[]).map((m) => {
            const isActive = m === mode;
            return (
              <button
                key={m}
                type="button"
                onClick={() => handleSelect(m)}
                className={`
                  flex w-full items-center justify-between
                  px-3 py-2 text-left
                  transition-colors
                  ${
                    isActive
                      ? "bg-violet-50/70 font-semibold text-neutral-900"
                      : "hover:bg-neutral-100"
                  }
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
  )
};
