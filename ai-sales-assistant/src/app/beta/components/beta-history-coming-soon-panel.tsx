"use client";

export function BetaHistoryComingSoonPanel() {
  return (
    <section className="w-full chat-shell min-[1400px]:h-screen flex flex-col justify-start min-[1400px]:justify-center px-0 min-[1400px]:px-4">
      <div className="relative w-full h-full min-[1400px]:h-[80vh] min-[1400px]:max-h-[80vh]">
        <div
          className="
            beta-panel flex h-full w-full flex-col
            rounded-3xl min-[1400px]:rounded-3xl border
            overflow-hidden
          "
        >
          <div className="border-b border-[rgba(203,213,225,0.56)] px-4 pb-4 pt-4 sm:px-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--beta-text-secondary)]">
              Your looks
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[var(--beta-text-primary)]">
              History coming soon
            </h2>
            <p className="mt-1 max-w-sm text-sm leading-6 text-[var(--beta-text-secondary)]">
              Saved try-ons are not live in this beta yet. Keep generating looks
              for now and we will add your history in a later update.
            </p>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center px-5 py-6 sm:px-6">
            <div className="beta-panel-subtle w-full max-w-md rounded-[28px] border p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--beta-accent-soft)] text-lg font-semibold text-[var(--beta-accent-strong)]">
                01
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[var(--beta-text-primary)]">
                Saved results are on the way
              </h3>
              <p className="mt-2 text-sm leading-6 text-[var(--beta-text-secondary)]">
                Once history is live, this tab will show the looks you generated
                while signed in.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
