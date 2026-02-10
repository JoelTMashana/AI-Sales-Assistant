"use client";

import { ProductListingGrid } from "./components/product-listing-grid";
import { ChatSection } from "./components/chat-section";
import { ProductOverlay } from "./components/product-overlay";
import { TryOnOverlay } from "./components/try-on-overlay";
import { Toast } from "./components/toast";
import { ModeSwitcher } from "./components/mode-switcher";
import { useShoppingAssistantController } from "./controllers/useShoppingAssistantController";
import "./style.css";

export default function Home() {
  const c = useShoppingAssistantController();

  return (
    <main
      className="
        flex h-screen w-full
        overflow-hidden
        bg-transparent font-sans
        max-w-[2200px] mx-auto px-6
      "
    >
      <div className="flex-1 flex items-center justify-center px-4">
        <div
          className="
            flex flex-col relative
            h-[95vh] max-h-[95vh] w-full
            rounded-3xl border border-neutral-200
            bg-white/90 shadow-sm
            overflow-hidden
          "
        >
          <ModeSwitcher mode={c.mode} setMode={c.setMode} />

          <ProductListingGrid
            isLoading={c.isLoading}
            isTransitioning={c.isTransitioning}
            incomingResults={c.incomingResults}
            visibleResults={c.visibleResults}
            gridContainerRef={c.gridContainerRef}
            sendItemToBasket={c.sendItemToBasket}
            onProductClick={c.handleProductClick}
            onTryOnReady={c.handleTryOnReady}
            tryOnCache={c.tryOnCache}
          />

          <ProductOverlay
            open={c.isOverlayOpen}
            product={c.selectedProduct}
            onClose={c.handleCloseOverlay}
          />

          <TryOnOverlay
            open={c.isTryOnOverlayOpen}
            imageBlob={c.tryOnBlob}
            onClose={c.handleCloseTryOnOverlay}
          />
        </div>
      </div>

      <ChatSection
        isTyping={c.isTyping}
        typingText={c.typingText}
        messages={c.messages}
        placeholderText={c.placeholderText}
        query={c.query}
        setQuery={c.setQuery}
        sendChat={c.sendChat}
      />

      <Toast />
    </main>
  );
}
