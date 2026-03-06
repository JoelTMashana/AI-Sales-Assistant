"use client";

type BetaMobileNavProps = {
  activePanel: "shop" | "chat" | "login";
  setActivePanel: (panel: "shop" | "chat" | "login") => void;
  showHistory: boolean;
  accountLabel: string;
};

export function BetaMobileNav({
  activePanel,
  setActivePanel,
  showHistory,
  accountLabel,
}: BetaMobileNavProps) {
  return (
    <nav
      className="
        sticky top-3 z-40
        relative flex items-center
        rounded-3xl border border-neutral-200
        bg-white px-4 py-3
        shadow-sm backdrop-blur
        mb-4
      "
      aria-label="Beta primary"
    >
      <div className="mx-auto flex items-center gap-4 text-xs border-b border-neutral-200">
        <button
          type="button"
          onClick={() => setActivePanel("chat")}
          className={`
            uppercase inline-flex items-center justify-center
            h-8 w-16 px-1 text-xs font-medium
            border-b-2 transition-colors focus:outline-none focus:ring-0
            ${
              activePanel === "chat"
                ? "border-neutral-900 text-neutral-900"
                : "border-transparent text-neutral-500 hover:text-neutral-800"
            }
          `}
        >
          Try-on
        </button>

        {showHistory && (
          <button
            type="button"
            onClick={() => setActivePanel("shop")}
            className={`
              uppercase inline-flex items-center justify-center
              h-8 w-16 px-1 text-xs font-medium
              border-b-2 transition-colors focus:outline-none focus:ring-0
              ${
                activePanel === "shop"
                  ? "border-neutral-900 text-neutral-900"
                  : "border-transparent text-neutral-500 hover:text-neutral-800"
              }
            `}
          >
            History
          </button>
        )}

        <button
          type="button"
          onClick={() => setActivePanel("login")}
          className={`
            uppercase inline-flex items-center justify-center
            h-8 w-16 px-1 text-xs font-medium
            border-b-2 transition-colors focus:outline-none focus:ring-0
            ${
              activePanel === "login"
                ? "border-neutral-900 text-neutral-900"
                : "border-transparent text-neutral-500 hover:text-neutral-800"
            }
          `}
        >
          {accountLabel}
        </button>
      </div>
    </nav>
  );
}

