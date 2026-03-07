"use client";

import { useState } from "react";
import {
  BetaHistoryPreviewOverlay,
  HistoryLookArt,
  type HistoryLook,
} from "@/app/beta/components/beta-history-preview-overlay";

const mockLooks: HistoryLook[] = [
  {
    id: "look-1",
    title: "Dark denim test",
    note: "Boxy jacket, loose denim, clean trainer balance.",
    timestamp: "2h ago",
    tag: "Recent",
    colorA: "#11263a",
    colorB: "#0f766e",
    accent: "rgba(18, 47, 93, 0.48)",
  },
  {
    id: "look-2",
    title: "Soft neutral fit",
    note: "Cream layers with a softer top-half silhouette.",
    timestamp: "Yesterday",
    tag: "Saved",
    colorA: "#2d1f39",
    colorB: "#0f766e",
    accent: "rgba(255, 255, 255, 0.16)",
  },
  {
    id: "look-3",
    title: "Weekend street look",
    note: "Relaxed proportions, more attitude, cleaner contrast.",
    timestamp: "2d ago",
    tag: "Trending",
    colorA: "#0f172a",
    colorB: "#155e75",
    accent: "rgba(45, 212, 191, 0.24)",
  },
  {
    id: "look-4",
    title: "Monochrome layer",
    note: "Deeper shadows, sharper jacket line, heavier base.",
    timestamp: "3d ago",
    tag: "Saved",
    colorA: "#111827",
    colorB: "#1d4ed8",
    accent: "rgba(255, 255, 255, 0.14)",
  },
  {
    id: "look-5",
    title: "Evening switch-up",
    note: "Cleaner neckline and stronger jacket shape for night.",
    timestamp: "4d ago",
    tag: "Recent",
    colorA: "#172554",
    colorB: "#0f766e",
    accent: "rgba(15, 23, 42, 0.24)",
  },
  {
    id: "look-6",
    title: "Light wash experiment",
    note: "Brighter mid-tones with a more casual finish.",
    timestamp: "Last week",
    tag: "Archive",
    colorA: "#164e63",
    colorB: "#14b8a6",
    accent: "rgba(255, 255, 255, 0.12)",
  },
];

const masonryTileHeights = [
  "aspect-[4/5.3]",
  "aspect-[4/6.1]",
  "aspect-[4/4.7]",
  "aspect-[4/5.8]",
];

export function BetaHistoryPanel() {
  const [selectedLook, setSelectedLook] = useState<HistoryLook | null>(null);

  return (
    <>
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
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--beta-text-secondary)]">
                    Your looks
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[var(--beta-text-primary)]">
                    Previous try-ons
                  </h2>
                  <p className="mt-1 max-w-sm text-sm leading-6 text-[var(--beta-text-secondary)]">
                    A saved grid of fits you have already tested. Tap any card to
                    open it full size.
                  </p>
                </div>
                <div className="shrink-0 rounded-full border border-[rgba(203,213,225,0.72)] bg-[rgba(255,255,255,0.76)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--beta-text-secondary)]">
                  {mockLooks.length} looks
                </div>
              </div>

            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-4 sm:px-4">
              <div className="columns-2 gap-3 [column-fill:_balance]">
                {mockLooks.map((look, index) => (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => setSelectedLook(look)}
                    className="mb-3 block w-full break-inside-avoid overflow-hidden rounded-[28px] text-left shadow-[0_18px_38px_rgba(1,15,26,0.16)] ring-1 ring-[rgba(255,255,255,0.2)] transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <HistoryLookArt
                      look={look}
                      className={masonryTileHeights[index % masonryTileHeights.length]}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <BetaHistoryPreviewOverlay
        open={Boolean(selectedLook)}
        look={selectedLook}
        onClose={() => setSelectedLook(null)}
      />
    </>
  );
}
