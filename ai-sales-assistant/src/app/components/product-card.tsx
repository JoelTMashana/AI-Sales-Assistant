import { useState } from "react";
import { ShoppingBasket, Shirt } from "lucide-react";
import { useAppStore } from "@/lib/store";

export const ProductCard = ({
  r,
  sendItemToBasket,
  onClick,
  onTryOnReady,
  cachedBlob,
}) => {
  const mode = useAppStore((s) => s.mode);
  const userImage = useAppStore((s) => s.userImage);
  const setToast = useAppStore((s) => s.setToast);

  const tryOnEnabled = mode === "try-on";
  
  const isTryingOn = useAppStore((s) => s.isTryingOn);
  const setIsTryingOn = useAppStore((s) => s.setIsTryingOn);
  const [tryOnBlob, setTryOnBlob] = useState<Blob | null>(null);

  const handleTryOnClick = async (e: React.MouseEvent) => {
  e.stopPropagation();

  if (!tryOnEnabled) {
    setToast({
      type: "info",
      message: "Switch to Try-On mode first to use this.",
    });
    return;
  }

  if (!userImage) {
    setToast({
      type: "error",
      message: "Upload a selfie first before trying on.",
    });
    return;
  }

  if (!r.image) {
    setToast({
      type: "error",
      message: "This product has no image available for try-on.",
    });
    return;
  }

  // If we already have a cached blob, just open overlay
  if (cachedBlob) {
    onTryOnReady?.(r.id, cachedBlob);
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

      console.error("try-on failed", res.status);
      setToast({ type: "error", message });
      return;
    }

    const blob = await res.blob();
    setTryOnBlob(blob);

    // Tell parent: cache this + open overlay
      onTryOnReady?.(r.id, blob);

      // optional:
      // setToast({ type: "success", message: "Try-on ready!" });
    } catch (err) {
      console.error("try-on error", err);
      setToast({
        type: "error",
        message: "Something went wrong with try-on. Please try again.",
      });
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
        transition-transform
        hover:-translate-y-0.5   
        bg-transparent
        
        "
      >
        <div className="aspect-[2/3] bg-gray-100 flex items-center justify-center rounded-[3px] ">
          <img
            src={r.image || "/placeholder.png"}
            alt={r.title}
            className="object-cover w-full h-full rounded-[3px] product-image"
          />
        </div>

        <div className="flex items-center justify-between px-3 py-2 overflow-hidden">
          <div className="flex flex-col flex-grow overflow-hidden pr-2">
            <p className="text-sm text-gray-800 truncate">{r.title}</p>
            <p className="text-sm text-gray-500">£{r.price}</p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                sendItemToBasket(r, 1);
              }}
              className="cursor-pointer p-1 text-gray-500 hover:text-black transition flex-shrink-0"
            >
              <ShoppingBasket className="w-5 h-5" />
            </button>

            <button
              type="button"
              disabled={isTryingOn} // ← only block clicks while request in flight
              onClick={handleTryOnClick}
              className={`p-1 transition flex-shrink-0 rounded-full ${
                isTryingOn
                  ? "cursor-wait text-gray-400 animate-pulse"
                  : isReady
                  ? "cursor-pointer bg-black text-white"
                  : tryOnEnabled
                  ? "cursor-pointer text-gray-700 hover:text-black"
                  : "cursor-pointer text-gray-400 hover:text-gray-600" // clickable but “softer”
              }`}
            >
              <Shirt className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
