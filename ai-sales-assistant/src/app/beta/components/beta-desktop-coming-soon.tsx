import { BetaAppAtmosphere } from "@/app/beta/components/beta-app-atmosphere";

type BetaDesktopComingSoonProps = {
  className?: string;
};

export function BetaDesktopComingSoon({
  className = "",
}: BetaDesktopComingSoonProps) {
  return (
    <main
      className={`beta-theme beta-brand-gradient relative isolate min-h-screen overflow-hidden ${className}`.trim()}
    >
      <BetaAppAtmosphere />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-2xl rounded-3xl border border-[var(--beta-border)] bg-[var(--beta-surface)] p-10 text-center shadow-sm">
          <h1 className="text-3xl font-semibold text-[var(--beta-text-primary)]">
            Desktop version coming soon
          </h1>
          <p className="mt-3 text-sm text-[var(--beta-text-secondary)]">
            Please use your phone or tablet to access the beta for now.
          </p>
        </div>
      </div>
    </main>
  );
}
