"use client";

type HistoryLook = {
  id: string;
  title: string;
  note: string;
  timestamp: string;
  tag: string;
  colorA: string;
  colorB: string;
  accent: string;
};

type BetaHistoryPreviewOverlayProps = {
  open: boolean;
  look: HistoryLook | null;
  onClose: () => void;
};

function HistoryLookArt({
  look,
  className = "aspect-[4/5]",
}: {
  look: HistoryLook;
  className?: string;
}) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-[28px] ${className}`}
      style={{
        background: `linear-gradient(155deg, ${look.colorA} 0%, ${look.colorB} 100%)`,
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.22),transparent_32%),linear-gradient(180deg,rgba(255,255,255,0.04),rgba(0,0,0,0.18))]" />
      <div className="absolute left-[14%] top-[12%] h-[18%] w-[42%] rounded-full border border-white/18 bg-white/7" />
      <div className="absolute right-[12%] top-[18%] h-[14%] w-[14%] rounded-[16px] bg-black/14 ring-1 ring-white/10" />
      <div className="absolute left-1/2 top-[24%] h-[52%] w-[40%] -translate-x-1/2 rounded-[42%] bg-[rgba(255,255,255,0.08)] blur-[1px]" />
      <div className="absolute left-1/2 top-[26%] h-[16%] w-[18%] -translate-x-1/2 rounded-full bg-[rgba(255,255,255,0.18)]" />
      <div className="absolute left-1/2 top-[40%] h-[32%] w-[36%] -translate-x-1/2 rounded-[34px] bg-[rgba(255,255,255,0.14)]" />
      <div
        className="absolute left-1/2 top-[46%] h-[18%] w-[44%] -translate-x-1/2 rounded-[28px]"
        style={{ backgroundColor: look.accent }}
      />
      <div className="absolute left-[14%] right-[14%] bottom-[12%] h-[16%] rounded-[18px] border border-white/10 bg-black/16" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,0.36))]" />
    </div>
  );
}

export function BetaHistoryPreviewOverlay({
  open,
  look,
  onClose,
}: BetaHistoryPreviewOverlayProps) {
  if (!open || !look) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 backdrop-blur-[3px] sm:p-4">
      <div className="beta-panel flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border shadow-xl">
        <div className="relative p-3 sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-6 top-6 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(203,213,225,0.72)] bg-[rgba(255,255,255,0.94)] text-sm font-semibold text-[var(--beta-text-secondary)] shadow-[0_8px_18px_rgba(1,15,26,0.12)] transition-colors hover:bg-[rgba(241,245,249,0.96)] hover:text-[var(--beta-text-primary)]"
            aria-label="Close look preview"
          >
            X
          </button>

          <HistoryLookArt look={look} />
        </div>

        <div className="border-t border-[rgba(203,213,225,0.68)] px-4 py-4 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--beta-accent-strong)]">
                {look.tag}
              </p>
              <h3 className="mt-1 text-xl font-semibold tracking-[-0.03em] text-[var(--beta-text-primary)]">
                {look.title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-[var(--beta-text-secondary)]">
                {look.note}
              </p>
            </div>
            <span className="rounded-full bg-[rgba(241,245,249,0.82)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--beta-text-secondary)]">
              {look.timestamp}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-4xl border border-[rgba(203,213,225,0.74)] bg-[rgba(255,255,255,0.94)] px-3 text-sm font-semibold text-[var(--beta-text-primary)] transition-colors hover:bg-[rgba(241,245,249,0.96)]"
            >
              Close
            </button>
            <button
              type="button"
              className="h-10 rounded-4xl bg-[var(--beta-accent-strong)] px-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--beta-accent)]"
            >
              View details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export { HistoryLookArt };
export type { HistoryLook };
