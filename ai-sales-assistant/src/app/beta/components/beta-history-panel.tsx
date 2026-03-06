"use client";

export function BetaHistoryPanel() {
  return (
    <div
      className="
        flex flex-col relative
        h-[95vh] max-h-[95vh] w-full
        rounded-3xl min-[1400px]:rounded-3xl border border-[var(--beta-border)]
        bg-[var(--beta-surface)] shadow-sm
        overflow-hidden
        items-center justify-center
      "
    >
      <h2 className="text-2xl font-semibold text-[var(--beta-text-primary)]">Coming soon</h2>
    </div>
  );
}
