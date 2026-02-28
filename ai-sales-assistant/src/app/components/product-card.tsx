import { useState } from "react";
import { useAppStore } from "@/lib/store";

export const ProductCard = ({
  r,
  sendItemToBasket,
  onClick,
  onTryOnReady,
  cachedBlob,
}) => {
  const userImage = useAppStore((s) => s.userImage);
  const setToast = useAppStore((s) => s.setToast);

  const tryOnEnabled = !!userImage;
  
  const isTryingOn = useAppStore((s) => s.isTryingOn);
  const setIsTryingOn = useAppStore((s) => s.setIsTryingOn);
  const [tryOnBlob, setTryOnBlob] = useState<Blob | null>(null);

  const handleTryOnClick = async (e: React.MouseEvent) => {
  e.stopPropagation();

  if (!userImage) {
    setToast({
      type: "error",
      message: "Upload a selfie first before trying on.",
    });
    return;
  }

  if (!r.image) {
    console.warn("Try-on unavailable: product has no image.");
    return;
  }

  // If we already have a cached blob, just open overlay
  if (cachedBlob) {
    onTryOnReady?.(r, cachedBlob);
    return;
  }

  try {
    setIsTryingOn(true);

    const formData = new FormData();
    formData.append("userImage", userImage);
    formData.append("garmentImageUrl", r.image);
    formData.append(
      "garmentPrompt",
      r.description || r.title || "Clothing item"
    );

    const res = await fetch("/api/try-on", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      let message = "Try-on failed. Please try again.";
      console.log('staus', res.status)
      if (res.status === 429) {
        message =
          "The try-on model is busy / rate-limited. Please try again in a moment.";
      } else {
          try {
            const data = await res.json();
            if (data?.error) message = data.error;
        } catch {
            // ignore JSON parse issues
        }
      }

      console.error("try-on failed", res.status, message);
      return;
    }

    const blob = await res.blob();
    setTryOnBlob(blob);

    // Tell parent: cache this + open overlay
      onTryOnReady?.(r, blob);

      // optional:
      // setToast({ type: "success", message: "Try-on ready!" });
    } catch (err) {
      console.error("try-on error", err);
    } finally {
      setIsTryingOn(false);
    }
  };

  const isReady = !!cachedBlob; // keep for button styling

  return (
    <>
      <div
        onClick={() => onClick?.(r)}
        className="
        cursor-pointer 
        bg-transparent
        "
      >
        <div className="aspect-[2/3] bg-gray-100 flex items-center justify-center rounded-[3px] mb-1">
          <img
            src={r.image || "/placeholder.png"}
            alt={r.title}
            className="object-cover w-full h-full rounded-[3px] product-image"
          />
        </div>

        <div className="flex flex-col py-2 overflow-hidden">
          <div className="flex items-start justify-between gap-2 mb-2">
            <p className="text-sm text-gray-800 tracking-wide capitalize leading-5 min-h-[2.5rem] max-h-[2.5rem] overflow-hidden">{r.title}</p>
            <p className="text-sm font-semibold text-black-800 whitespace-nowrap">£{r.price}</p>
          </div>

          <div className="mt-2 flex flex-col gap-2">
            {!tryOnEnabled && (
              <p className="text-xs text-gray-500">
                Upload a selfie in the Style tab to try on garments.
              </p>
            )}
            <button
              type="button"
              disabled={isTryingOn} // only block clicks while request in flight
              onClick={handleTryOnClick}
              className={`w-full rounded-md px-3 py-2 text-xs font-medium transition ${
                isTryingOn
                  ? "cursor-wait border border-gray-200 bg-gray-100 text-gray-400 animate-pulse"
                  : isReady
                  ? "cursor-pointer bg-black text-white"
                  : tryOnEnabled
                  ? "cursor-pointer border border-gray-200 bg-white text-gray-900 hover:border-gray-300 hover:bg-gray-50"
                  : "cursor-pointer border border-gray-200 bg-white text-gray-400 hover:border-gray-300 hover:bg-gray-50" // clickable but softer
              }`}
            >
              {isReady ? "View try on" : "Try on"}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                sendItemToBasket(r, 1);
              }}
              className="w-full cursor-pointer rounded-md bg-black px-3 py-2 text-xs font-medium text-white transition hover:bg-gray-900"
            >
              Add to cart
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
