import { LoadingCard } from "./loading-card";
import { ProductCard } from "./product-card";
import { useAppStore } from "@/lib/store";

export const ProductListingGrid = ({
  isLoading,
  isTransitioning,
  incomingResults,
  visibleResults,
  gridContainerRef,
  sendItemToBasket,
  onProductClick,
  onTryOnReady,
  tryOnCache,
}) => {
  const userImage = useAppStore((s) => s.userImage);
  const gridBase =
    "grid grid-cols-1 sm:grid-cols-3 p-3 sm:p-6 pb-10 sm:pb-6 gap-3 sm:gap-6";

  return (
    <section
      className="w-full overflow-y-auto plp-scroll overscroll-contain"
      ref={gridContainerRef}
    >
      {!userImage && (
        <div className="px-3 sm:px-6 pt-3 sm:hidden">
          <div className="text-xs text-black-500 text-center rounded-md border border-gray-200 bg-white px-3 py-2">
            Upload a selfie in the Style tab to try on garments.
          </div>
        </div>
      )}
      {userImage && (
        <div className="px-3 sm:px-6 pt-3 sm:hidden">
          <div className="uppercase text-xs text-white text-center rounded-md border border-gray-200 bg-black px-3 py-2">
            Free shipping on orders over £100
          </div>
        </div>
      )}
      {isLoading ? (
        <div className={`${gridBase} animate-fadeIn`}>
          {Array.from({ length: 9 }).map((_, i) => (
            <LoadingCard key={i} />
          ))}
        </div>
      ) : (
        <>
          {/* Current visible grid */}
          <div
            className={`
              ${gridBase}
              transition-opacity duration-500 ease-in-out
              ${isTransitioning ? "opacity-0" : "opacity-100"}
            `}
          >
            {visibleResults.map((r) => (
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
                ${gridBase}
                transition-opacity duration-500 ease-in-out
                opacity-0 animate-fadeIn
              `}
              style={{ animationDelay: "200ms" }}
            >
              {incomingResults.map((r) => (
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
  );
};
