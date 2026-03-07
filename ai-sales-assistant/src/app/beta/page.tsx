import Link from "next/link";
import { BetaDesktopComingSoon } from "@/app/beta/components/beta-desktop-coming-soon";
import { BetaHeroBackdrop } from "@/app/beta/components/beta-hero-backdrop";

export default function BetaPage() {
  return (
    <>
      <BetaDesktopComingSoon className="hidden min-[1367px]:block" />

      <main className="beta-theme beta-brand-gradient relative isolate min-[1367px]:hidden min-h-screen overflow-hidden">
        <BetaHeroBackdrop />

        <section className="relative z-10 mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-end px-5 pb-6 pt-24 sm:px-8 sm:pb-10 sm:pt-28 lg:px-12 lg:pb-14">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/68 sm:text-xs">
              Join Orbit Beta
            </p>

            <h1 className="mt-4 text-5xl font-black leading-[0.92] tracking-[-0.05em] text-white sm:max-w-[11ch] sm:text-7xl lg:text-8xl">
              <span className="block sm:inline">Try on</span>{" "}
              <span className="block bg-[linear-gradient(90deg,#ccfbf1_0%,#99f6e4_45%,#5eead4_100%)] bg-clip-text text-transparent sm:inline">
                any outfit
              </span>{" "}
              <span className="block sm:inline">before you buy</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-white/78 sm:text-lg">
              Upload a selfie, drop in a screenshot from any store or social app,
              and get a fast visual preview before you spend
            </p>
          </div>

          <div className="mt-10 w-full max-w-md">
            <Link
              href="/beta/try-on"
              className="group inline-flex h-[72px] w-full items-center rounded-full bg-[linear-gradient(90deg,#0f766e_0%,#14b8a6_52%,#2dd4bf_100%)] p-2 text-white shadow-[0_18px_40px_rgba(13,148,136,0.35)] transition-transform duration-200 hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-0"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black/20 text-base font-semibold ring-1 ring-white/15">
                -&gt;
              </span>
              <span className="flex-1 pr-5 text-center text-2xl font-medium tracking-[-0.02em]">
                Get started
              </span>
            </Link>

            <p className="mt-3 text-sm text-white/58">
              No quiz. No long setup. Free credits
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
