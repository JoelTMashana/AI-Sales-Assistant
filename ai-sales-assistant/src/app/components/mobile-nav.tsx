"use client";

import { ModeSwitcher } from "./mode-switcher";

type MobileNavProps = {
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;
  mode: "search" | "try-on";
  setMode: (mode: "search" | "try-on") => void;
  onClose: () => void;
};

export const MobileNav = ({
  isChatOpen,
  setIsChatOpen,
  mode,
  setMode,
  onClose,
}: MobileNavProps) => {
  return (
    <nav
      className="
        min-[1400px]:hidden sticky top-3 z-40
        flex items-center justify-between
        rounded-t-2xl rounded-b-none border border-neutral-200
        bg-white/95 px-4 py-3
        shadow-sm backdrop-blur
        mb-4
      "
      aria-label="Primary"
    >
      <div className="flex items-center gap-2">
        <ModeSwitcher mode={mode} setMode={setMode} placement="inline" />
      </div>
      <div className="flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setIsChatOpen(false)}
          className={`
            inline-flex items-center justify-center
            h-8 rounded-full border border-neutral-200
            px-3 text-xs font-medium
            shadow-sm transition
            focus:outline-none focus:ring-2 focus:ring-neutral-300
            active:translate-y-[1px]
            ${
              isChatOpen
                ? "bg-white text-neutral-700 hover:bg-neutral-50"
                : "bg-neutral-900 text-white hover:bg-neutral-800"
            }
          `}
        >
          Shop
        </button>
        <button
          type="button"
          onClick={() => setIsChatOpen(true)}
          className={`
            inline-flex items-center justify-center
            h-8 rounded-full border border-neutral-200
            px-3 text-xs font-medium
            shadow-sm transition
            focus:outline-none focus:ring-2 focus:ring-neutral-300
            active:translate-y-[1px]
            ${
              isChatOpen
                ? "bg-neutral-900 text-white hover:bg-neutral-800"
                : "bg-white text-neutral-700 hover:bg-neutral-50"
            }
          `}
        >
          Chat
        </button>
        <button
          type="button"
          onClick={onClose}
          className="
            flex items-center justify-center
            w-8 h-8 rounded-full
            border border-neutral-200
            bg-white text-neutral-600
            hover:bg-neutral-50 hover:text-neutral-900
            shadow-sm text-sm transition
            focus:outline-none focus:ring-2 focus:ring-neutral-300
            active:translate-y-[1px]
            cursor-pointer
          "
          aria-label="Close"
        >
          ✕
        </button>
      </div>
    </nav>
  );
};
