import {LoadingCard} from "./loading-card";
import {ProductCard} from "./product-card";

export const ProductListingGrid = ({
    isLoading,
    isTransitioning,
    incomingResults,
    visibleResults,
    gridContainerRef,
    sendItemToBasket,
    onProductClick,
    onTryOnReady,
    tryOnCache
  }) => {

    return (
            <section 
              className="w-full overflow-y-auto plp-scroll overscroll-contain" 
              ref={gridContainerRef}>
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
                      p-6 grid grid-cols-3 gap-x-1 gap-6
                      transition-opacity duration-500 ease-in-out
                      ${isTransitioning ? "opacity-0" : "opacity-100"}
                    `}
                  >
                    {visibleResults.map((r, i) => (
                      <ProductCard 
                        key={r.id} 
                        r={r} 
                        sendItemToBasket={sendItemToBasket}
                        onClick={() => onProductClick?.(r)} 
                        onTryOnReady={onTryOnReady}
                        cachedBlob={tryOnCache?.[String(r.id)]}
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
                          key={r.id} 
                          r={r} 
                          sendItemToBasket={sendItemToBasket}
                          onClick={() => onProductClick?.(r)}
                          onTryOnReady={onTryOnReady}
                          cachedBlob={tryOnCache?.[String(r.id)]} 
                        />
                      ))}
                    </div>
                  )}
                </>
                )}
              </section>
        
    )
}