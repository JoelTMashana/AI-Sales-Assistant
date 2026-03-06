"use client";

export function BetaHistoryPanel() {
  return (
    <section className="w-full chat-shell min-[1400px]:h-screen flex flex-col justify-start min-[1400px]:justify-center px-0 min-[1400px]:px-4">
      <div className="relative w-full h-full min-[1400px]:h-[80vh] min-[1400px]:max-h-[80vh]">
        <div
          className="
            beta-panel flex h-full w-full flex-col
            rounded-3xl min-[1400px]:rounded-3xl border
            overflow-hidden
            items-center justify-center
          "
        >
          <h2 className="text-2xl font-semibold text-[var(--beta-text-primary)]">
            Coming soon
          </h2>
        </div>
      </div>
    </section>
  );
}
