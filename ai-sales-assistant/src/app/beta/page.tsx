"use client";

import { MobileNav } from "@/app/components/mobile-nav";
import { TryOnGeneratorCard } from "@/app/components/try-on-generator-card";
import { useState } from "react";

export default function BetaPage() {
  const [activePanel, setActivePanel] = useState<"shop" | "chat">("chat");

  return (
    <main
      className="
        flex flex-col min-[1400px]:flex-row
        overflow-hidden
        bg-transparent font-sans
        max-w-[2200px] mx-auto px-3 sm:px-6
      "
    >
      <MobileNav
        activePanel={activePanel}
        setActivePanel={setActivePanel}
        highlightBrowse={false}
        chatLabel="Try-on"
        shopLabel="History"
        showClose={false}
      />

      <div
        className={`flex-1 items-center justify-center px-0 min-[1400px]:px-4 ${
          activePanel === "shop" ? "flex" : "hidden min-[1400px]:flex"
        }`}
      >
        <div
          className="
            flex flex-col relative
            h-[95vh] max-h-[95vh] w-full
            rounded-b-3xl rounded-t-none min-[1400px]:rounded-3xl border border-neutral-200
            bg-white shadow-sm
            overflow-hidden
            items-center justify-center
          "
        >
          <h2 className="text-2xl font-semibold text-neutral-900">Coming soon</h2>
        </div>
      </div>

      <div
        className={`${
          activePanel === "chat" ? "block" : "hidden"
        } min-[1400px]:block w-full min-[1400px]:w-[25%]`}
      >
        <TryOnGeneratorCard/>
      </div>
    </main>
  );
}
