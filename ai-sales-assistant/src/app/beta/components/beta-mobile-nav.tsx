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
        flex items-center
        beta-nav-shell rounded-4xl border px-4 py-3
        mb-6
      "
      aria-label="Beta primary"
    >
      <div className="mx-auto flex items-center gap-4 text-xs border-b border-[rgba(148,163,184,0.34)]">
        <button
          type="button"
          onClick={() => setActivePanel("chat")}
          className={`
            uppercase inline-flex items-center justify-center 
            h-8 w-16 px-1 text-xs font-medium
            border-b-2 transition-colors focus:outline-none focus:ring-0
            ${
              activePanel === "chat"
                ? "border-[var(--beta-accent-strong)] text-[var(--beta-accent-strong)]"
                : "border-transparent text-[var(--beta-text-muted)] hover:text-[var(--beta-text-primary)]"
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
                  ? "border-[var(--beta-accent-strong)] text-[var(--beta-accent-strong)]"
                  : "border-transparent text-[var(--beta-text-muted)] hover:text-[var(--beta-text-primary)]"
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
                ? "border-[var(--beta-accent-strong)] text-[var(--beta-accent-strong)]"
                : "border-transparent text-[var(--beta-text-muted)] hover:text-[var(--beta-text-primary)]"
            }
          `}
        >
          {accountLabel}
        </button>
      </div>
    </nav>
  );
}
