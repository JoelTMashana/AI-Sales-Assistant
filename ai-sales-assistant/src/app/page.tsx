"use client";

import { ProductListingGrid } from "./components/product-listing-grid";
import { ChatSection } from "./components/chat-section";
import { ProductOverlay } from "./components/product-overlay";
import { TryOnOverlay } from "./components/try-on-overlay";
import { Toast } from "./components/toast";
import { ModeSwitcher } from "./components/mode-switcher";
import { useShoppingAssistantController } from "./controllers/useShoppingAssistantController";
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
    if (!isChatOpen) return;
    if (!shoppingAssistantController.lastSearchFromChatAt) return;
    if (hasAutoSwitchedRef.current) return;
    if (
      lastAutoSwitchRef.current ===
      shoppingAssistantController.lastSearchFromChatAt
    ) {
      return;
    }
    if (shoppingAssistantController.messages.length < 2) return;

    const lastMessage =
      shoppingAssistantController.messages[shoppingAssistantController.messages.length - 1];
    const prevMessage =
      shoppingAssistantController.messages[shoppingAssistantController.messages.length - 2];

    if (lastMessage.sender !== "AI Assistant") return; // This might cause a bug if API fails to return message
    if (prevMessage.sender !== "User") return;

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
      <nav
        className="
          min-[1400px]:hidden sticky top-3 z-40
          flex items-center justify-between
          rounded-2xl border border-neutral-200
          bg-white/95 px-4 py-3
          shadow-sm backdrop-blur
          mb-4
        "
        aria-label="Primary"
      >
        <div className="flex items-center gap-2">
          <ModeSwitcher
            mode={shoppingAssistantController.mode}
            setMode={shoppingAssistantController.setMode}
            placement="inline"
          />
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setIsChatOpen(false)}
            className={`
              inline-flex items-center justify-center
              h-8 rounded-full border border-neutral-200
              px-3 text-xs font-medium
              shadow-sm transition
              focus:outline-none focus:ring-2 focus:ring-neutral-300
              active:translate-y-[1px]
              ${
                isChatOpen
                  ? "bg-white text-neutral-700 hover:bg-neutral-50"
                  : "bg-neutral-900 text-white hover:bg-neutral-800"
              }
            `}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => setIsChatOpen(true)}
            className={`
              inline-flex items-center justify-center
              h-8 rounded-full border border-neutral-200
              px-3 text-xs font-medium
              shadow-sm transition
              focus:outline-none focus:ring-2 focus:ring-neutral-300
              active:translate-y-[1px]
              ${
                isChatOpen
                  ? "bg-neutral-900 text-white hover:bg-neutral-800"
                  : "bg-white text-neutral-700 hover:bg-neutral-50"
              }
            `}
          >
            Chat
          </button>
          <button
            type="button"
            onClick={handleCloseClick}
            className="
              flex items-center justify-center
              w-8 h-8 rounded-full
              border border-neutral-200
              bg-white text-neutral-600
              hover:bg-neutral-50 hover:text-neutral-900
              shadow-sm text-sm transition
              focus:outline-none focus:ring-2 focus:ring-neutral-300
              active:translate-y-[1px]
              cursor-pointer
            "
            aria-label="Close"
          >
            X
          </button>
        </div>
      </nav>
      <div
        className={`flex-1 items-center justify-center px-0 min-[1400px]:px-4 ${
          isChatOpen ? "hidden min-[1400px]:flex" : "flex"
        }`}
      >
        <div
          className="
            flex flex-col relative
            h-[95vh] max-h-[95vh] w-full
            rounded-3xl border border-neutral-200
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
