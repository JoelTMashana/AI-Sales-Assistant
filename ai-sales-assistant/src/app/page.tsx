"use client";

import { ProductListingGrid } from "./components/product-listing-grid";
import { ChatSection } from "./components/chat-section";
import { ProductOverlay } from "./components/product-overlay";
import { TryOnOverlay } from "./components/try-on-overlay";
import { Toast } from "./components/toast";
import { ModeSwitcher } from "./components/mode-switcher";
import { MobileNav } from "./components/mobile-nav";
import {
  shouldAutoSwitchToShop,
  useShoppingAssistantController,
} from "./controllers/useShoppingAssistantController";
import "./style.css";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const shoppingAssistantController = useShoppingAssistantController();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const lastAutoSwitchRef = useRef<number | null>(null);
  const hasAutoSwitchedRef = useRef(false);
  const handleCloseClick = () => {
    window.parent.postMessage({ type: "AI_ASSISTANT_CLOSE" }, "*");
  };

  useEffect(() => {
    const isTabletOrSmaller =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1399px)").matches;

    if (isTabletOrSmaller) setIsChatOpen(true);

  }, []);

  useEffect(() => {
    const isTabletOrSmaller =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1399px)").matches;

    if (!isTabletOrSmaller) return;
    
    const shouldAutoSwitch = shouldAutoSwitchToShop({
      isChatOpen,
      messages: shoppingAssistantController.messages,
      lastSearchFromChatAt: shoppingAssistantController.lastSearchFromChatAt,
      hasAutoSwitched: hasAutoSwitchedRef.current,
      lastAutoSwitchAt: lastAutoSwitchRef.current,
    });

    if (!shouldAutoSwitch) return;

    lastAutoSwitchRef.current = shoppingAssistantController.lastSearchFromChatAt;
    const timer = setTimeout(() => {
      setIsChatOpen(false);
      hasAutoSwitchedRef.current = true;
    }, 1600);

    return () => clearTimeout(timer);
  }, [
    isChatOpen,
    shoppingAssistantController.messages,
    shoppingAssistantController.lastSearchFromChatAt,
  ]);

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
        isChatOpen={isChatOpen}
        setIsChatOpen={setIsChatOpen}
        mode={shoppingAssistantController.mode}
        setMode={shoppingAssistantController.setMode}
        onClose={handleCloseClick}
      />
      <div
        className={`flex-1 items-center justify-center px-0 min-[1400px]:px-4 ${
          isChatOpen ? "hidden min-[1400px]:flex" : "flex"
        }`}
      >
        <div
          className="
            flex flex-col relative
            h-[95vh] max-h-[95vh] w-full
            rounded-b-3xl rounded-t-none min-[1400px]:rounded-3xl border border-neutral-200
            bg-white/90 shadow-sm
            overflow-hidden
          "
        >
          <div className="hidden min-[1400px]:block">
            <ModeSwitcher
              mode={shoppingAssistantController.mode}
              setMode={shoppingAssistantController.setMode}
            />
          </div>

          <ProductListingGrid
            isLoading={shoppingAssistantController.isLoading}
            isTransitioning={shoppingAssistantController.isTransitioning}
            incomingResults={shoppingAssistantController.incomingResults}
            visibleResults={shoppingAssistantController.visibleResults}
            gridContainerRef={shoppingAssistantController.gridContainerRef}
            sendItemToBasket={shoppingAssistantController.sendItemToBasket}
            onProductClick={shoppingAssistantController.handleProductClick}
            onTryOnReady={shoppingAssistantController.handleTryOnReady}
            tryOnCache={shoppingAssistantController.tryOnCache}
          />

          <ProductOverlay
            open={shoppingAssistantController.isOverlayOpen}
            product={shoppingAssistantController.selectedProduct}
            onClose={shoppingAssistantController.handleCloseOverlay}
          />

          <TryOnOverlay
            open={shoppingAssistantController.isTryOnOverlayOpen}
            imageBlob={shoppingAssistantController.tryOnBlob}
            onClose={shoppingAssistantController.handleCloseTryOnOverlay}
          />
        </div>
      </div>
      <div
        className={`${isChatOpen ? "block" : "hidden"} min-[1400px]:block w-full min-[1400px]:w-[25%]`}
      >
        <ChatSection
          isTyping={shoppingAssistantController.isTyping}
          typingText={shoppingAssistantController.typingText}
          messages={shoppingAssistantController.messages}
          placeholderText={shoppingAssistantController.placeholderText}
          query={shoppingAssistantController.query}
          setQuery={shoppingAssistantController.setQuery}
          sendChat={shoppingAssistantController.sendChat}
          onClose={handleCloseClick}
        />
      </div>

      <Toast />
      {shoppingAssistantController.isTryingOn && (
        <div className="fixed bottom-0 left-0 right-0 z-50">
          <div className="tryon-progress" />
        </div>
      )}
    </main>
  );
}
