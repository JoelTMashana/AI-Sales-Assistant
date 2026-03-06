import Link from "next/link";

export default function BetaPage() {
  return (
    <main className="beta-theme beta-canvas-gradient min-h-screen px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-4xl flex-col justify-center">
        <section className="rounded-3xl border border-[var(--beta-border)] bg-[var(--beta-surface)] p-6 shadow-sm sm:p-10">
          <p className="inline-flex rounded-full border border-[var(--beta-border)] bg-[var(--beta-surface-subtle)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--beta-text-secondary)]">
            Beta Access
          </p>

          <h1 className="mt-4 text-3xl font-semibold leading-tight text-[var(--beta-text-primary)] sm:text-5xl">
            Try on any item in seconds.
          </h1>

          <p className="mt-4 max-w-2xl text-sm text-[var(--beta-text-secondary)] sm:text-base">
            Upload your selfie, add a screenshot from any store or social app, and
            instantly see how the look works on you before you buy.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--beta-border)] bg-[var(--beta-surface-subtle)] px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--beta-text-secondary)]">
                Any Source
              </p>
              <p className="mt-1 text-sm text-[var(--beta-text-primary)]">
                Product pages, IG, TikTok, screenshots.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--beta-border)] bg-[var(--beta-surface-subtle)] px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--beta-text-secondary)]">
                Fast Preview
              </p>
              <p className="mt-1 text-sm text-[var(--beta-text-primary)]">
                Get your first visual in under a minute.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--beta-border)] bg-[var(--beta-surface-subtle)] px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--beta-text-secondary)]">
                Weekly Credits
              </p>
              <p className="mt-1 text-sm text-[var(--beta-text-primary)]">
                Sign in for free try-ons every week.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/beta/try-on"
              className="inline-flex h-11 items-center justify-center rounded-4xl bg-[var(--beta-accent-strong)] px-6 text-sm font-semibold text-white transition-colors hover:bg-[var(--beta-accent)]"
            >
              Start Try-On Beta
            </Link>
            <p className="text-xs text-[var(--beta-text-muted)]">
              No styling quiz. No long setup. Upload and test immediately.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
