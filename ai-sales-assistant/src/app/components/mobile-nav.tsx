"use client";

type MobileNavProps = {
  activePanel: "shop" | "chat" | "voice";
  setActivePanel: (panel: "shop" | "chat" | "voice") => void;
  highlightBrowse: boolean;
  onClose: () => void;
};

export const MobileNav = ({
  activePanel,
  setActivePanel,
  highlightBrowse,
  onClose,
}: MobileNavProps) => {
  return (
    <nav
      className="
        min-[1400px]:hidden sticky top-3 z-40
        relative flex items-center
        rounded-t-2xl rounded-b-none border border-neutral-200
        bg-white/95 px-4 py-3
        shadow-sm backdrop-blur
        mb-4
      "
      aria-label="Primary"
    >
      <div className="mx-auto flex items-center gap-4 text-xs border-b border-neutral-200">
        <button
          type="button"
          onClick={() => setActivePanel("voice")}
          className={`
            inline-flex items-center justify-center
            h-8 w-16 px-1 text-xs font-medium
            border-b-2 transition-colors
            focus:outline-none focus:ring-0
            ${
              activePanel === "voice"
                ? "border-neutral-900 text-neutral-900"
                : "border-transparent text-neutral-500 hover:text-neutral-800"
            }
          `}
        >
          Talk
        </button>
        <button
          type="button"
          onClick={() => setActivePanel("chat")}
          className={`
            inline-flex items-center justify-center
            h-8 w-16 px-1 text-xs font-medium
            border-b-2 transition-colors
            focus:outline-none focus:ring-0
            ${
              activePanel === "chat"
                ? "border-neutral-900 text-neutral-900"
                : "border-transparent text-neutral-500 hover:text-neutral-800"
            }
          `}
        >
          Style
        </button>
        <button
          type="button"
          onClick={() => setActivePanel("shop")}
          className={`
            inline-flex items-center justify-center
            h-8 w-16 px-1 text-xs font-medium
            border-b-2 transition-colors
            focus:outline-none focus:ring-0
            ${
              activePanel === "shop"
                ? "border-neutral-900 text-neutral-900"
                : "border-transparent text-neutral-500 hover:text-neutral-800"
            }
            ${highlightBrowse ? "nav-pill-highlight" : ""}
          `}
        >
          Explore
        </button>
        <button
          type="button"
          onClick={onClose}
          className="
            absolute right-4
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
