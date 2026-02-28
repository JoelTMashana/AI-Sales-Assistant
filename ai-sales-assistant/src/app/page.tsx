"use client";

import { ProductListingGrid } from "./components/product-listing-grid";
import { ChatSection } from "./components/chat-section";
import { VoicePanel } from "./components/voice-panel";
import { ProductOverlay } from "./components/product-overlay";
import { TryOnOverlay } from "./components/try-on-overlay";
import { Toast } from "./components/toast";
import { MobileNav } from "./components/mobile-nav";
import { useShoppingAssistantController } from "./controllers/useShoppingAssistantController";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const shoppingAssistantController = useShoppingAssistantController();
  const [activePanel, setActivePanel] = useState<"shop" | "chat" | "voice">(
    "voice"
  );
  const [highlightBrowse, setHighlightBrowse] = useState(false);
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false);
  const [hasVoiceAwakened, setHasVoiceAwakened] = useState(false);
  const hasHighlightedRef = useRef(false);
  const pendingHighlightRef = useRef(false);
  const highlightDelayRef = useRef<number | null>(null);
  const highlightHideRef = useRef<number | null>(null);
  const handleCloseClick = () => {
    window.parent.postMessage({ type: "AI_ASSISTANT_CLOSE" }, "*");
  };

  useEffect(() => {
    const isTabletOrSmaller =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1399px)").matches;

    if (isTabletOrSmaller) setActivePanel("voice");
  }, []);

  useEffect(() => {
    console.log("[nav] activePanel:", activePanel);
  }, [activePanel]);

  useEffect(() => {
    if (activePanel !== "shop") return;
    setHighlightBrowse(false);
    if (highlightDelayRef.current) {
      window.clearTimeout(highlightDelayRef.current);
    }
    if (highlightHideRef.current) {
      window.clearTimeout(highlightHideRef.current);
    }
  }, [activePanel]);

  const startHighlight = () => {
    setHighlightBrowse(true);
    if (highlightHideRef.current) {
      window.clearTimeout(highlightHideRef.current);
    }
    highlightHideRef.current = window.setTimeout(() => {
      setHighlightBrowse(false);
    }, 10000);
  };

  const queueHighlight = () => {
    if (hasHighlightedRef.current) return;
    hasHighlightedRef.current = true;
    if (highlightDelayRef.current) {
      window.clearTimeout(highlightDelayRef.current);
    }
    highlightDelayRef.current = window.setTimeout(() => {
      startHighlight();
    }, 1000);
  };

  useEffect(() => {
    if (!shoppingAssistantController.lastSearchFromChatAt) return;
    if (hasHighlightedRef.current) return;

    if (isVoiceSpeaking) {
      pendingHighlightRef.current = true;
      return;
    }

    queueHighlight();
  }, [isVoiceSpeaking, shoppingAssistantController.lastSearchFromChatAt]);

  useEffect(() => {
    if (isVoiceSpeaking) return;
    if (!pendingHighlightRef.current) return;

    pendingHighlightRef.current = false;
    queueHighlight();
  }, [isVoiceSpeaking]);

  useEffect(() => {
    return () => {
      if (highlightDelayRef.current) {
        window.clearTimeout(highlightDelayRef.current);
      }
      if (highlightHideRef.current) {
        window.clearTimeout(highlightHideRef.current);
      }
    };
  }, []);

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
        highlightBrowse={highlightBrowse}
        onClose={handleCloseClick}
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
            bg-white/90 shadow-sm
            overflow-hidden
          "
        >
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
            product={shoppingAssistantController.tryOnProduct}
            onAddToCart={shoppingAssistantController.sendItemToBasket}
            onClose={shoppingAssistantController.handleCloseTryOnOverlay}
          />
        </div>
      </div>
      <div
        className={`${
          activePanel === "chat" || activePanel === "voice" ? "block" : "hidden"
        } min-[1400px]:block w-full min-[1400px]:w-[25%]`}
      >
        <div
          className={`${
            activePanel === "voice" ? "block" : "hidden"
          } min-[1400px]:hidden`}
        >
          <VoicePanel
            onTranscript={(text) => {
              if (!text.trim()) return;
              shoppingAssistantController.sendChat(text);
            }}
            onSpeakingChange={setIsVoiceSpeaking}
            hasAwakened={hasVoiceAwakened}
            onAwakenComplete={() => setHasVoiceAwakened(true)}
          />
        </div>
        <div
          className={`${
            activePanel === "chat" ? "block" : "hidden"
          } min-[1400px]:block`}
        >
          <ChatSection
            isTyping={shoppingAssistantController.isTyping}
            messages={shoppingAssistantController.messages}
            placeholderText={shoppingAssistantController.placeholderText}
            query={shoppingAssistantController.query}
            setQuery={shoppingAssistantController.setQuery}
            sendChat={shoppingAssistantController.sendChat}
            onClose={handleCloseClick}
          />
        </div>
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
