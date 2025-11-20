"use client"
import { useState } from "react";
import {LoadingCard} from "./loading-card";
import {ProductCard} from "./product-card";
import {ProductOverlay} from "./product-overlay";

export const ProductListingGrid = ({
    isLoading,
    isTransitioning,
    incomingResults,
    visibleResults,
    gridContainerRef,
    sendItemToBasket,
  }) => {

    const [selectedProduct, setSelectedProduct] = useState(null);
    const [isOverlayOpen, setIsOverlayOpen] = useState(false);

    
    const handleOpenProduct = (product) => {
      setSelectedProduct(product);
      setIsOverlayOpen(true);

      // Optional: inform AI context here or via store
      // sendSystemMessage(`User opened product: ${product.title}, id: ${product.id}, price: ${product.price}`);
    };

    return (
            <section className="w-[75%] overflow-y-auto" ref={gridContainerRef}>
              {/* Loading state */}
              {isLoading ? (
                <div
                  className="
                    p-6 grid grid-cols-3 gap-x-1 gap-y-8
                    animate-fadeIn
                  "
                >
                  {Array.from({ length: 9 }).map((_, i) => (
                    <LoadingCard key={i} />
                  ))}
                </div>
              ) : (
                <>
                  {/* Current visible grid */}
                  <div
                    className={`
                      p-6 grid grid-cols-3 gap-x-1 gap-y-8
                      transition-opacity duration-500 ease-in-out
                      ${isTransitioning ? "opacity-0" : "opacity-100"}
                    `}
                  >
                    {visibleResults.map((r, i) => (
                      <ProductCard 
                        key={i} 
                        r={r} 
                        sendItemToBasket={sendItemToBasket}
                        onClick={handleOpenProduct}
                      />
                    ))}
                  </div>
        
                  {/* Incoming new grid */}
                  {isTransitioning && (
                    <div
                      className={`
                        p-6 grid grid-cols-3 gap-x-1 gap-y-8
                        transition-opacity duration-500 ease-in-out
                        opacity-0 animate-fadeIn
                      `}
                      style={{ animationDelay: "200ms" }}
                    >
                      {incomingResults.map((r, i) => (
                        <ProductCard 
                          key={i} 
                          r={r} 
                          sendItemToBasket={sendItemToBasket}
                          onClick={handleOpenProduct} 
                        />
                      ))}
                    </div>
                  )}
                </>
                )}
                <ProductOverlay
                  product={selectedProduct}
                  open={isOverlayOpen}
                  onClose={() => setIsOverlayOpen(false)}
                />
              </section>
        
    )
}