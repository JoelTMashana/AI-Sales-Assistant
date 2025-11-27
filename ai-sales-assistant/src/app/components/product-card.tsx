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
  const tryOnEnabled = mode === "try-on";

  const [isTryingOn, setIsTryingOn] = useState(false);
  const [tryOnBlob, setTryOnBlob] = useState<Blob | null>(null);

  const handleTryOnClick = async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (!tryOnEnabled) return;
    if (!userImage) return;

    // If we already have a cached blob, just open overlay
    if (cachedBlob) {
      onTryOnReady?.(r.id, cachedBlob);
      return;
    }

    if (!r.image) return;

    try {
      setIsTryingOn(true);

      const formData = new FormData();
      formData.append("userImage", userImage);
      formData.append("garmentImageUrl", r.image);
      formData.append(
        "garmentPrompt",
        r.description || r.title || "Clothing item"
      );

      const res = await fetch("/api/try-on-gemini", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("try-on failed", res.status, errText);
        return;
      }

      const blob = await res.blob();
      setTryOnBlob(blob);

       // Tell parent: cache this + open overlay
      onTryOnReady?.(r.id, blob);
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
        className="bg-white overflow-hidden hover:shadow-md transition cursor-pointer"
      >
        <div className="aspect-[2/3] bg-gray-100 flex items-center justify-center">
          <img
            src={r.image || "/placeholder.png"}
            alt={r.title}
            className="object-cover w-full h-full"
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
              disabled={!tryOnEnabled || isTryingOn}
              onClick={handleTryOnClick}
              className={`p-1 transition flex-shrink-0 rounded-full ${
                !tryOnEnabled
                  ? "cursor-not-allowed text-gray-300"
                  : isTryingOn
                  ? "cursor-wait text-gray-400 animate-pulse"
                  : isReady
                  ? "cursor-pointer bg-black text-white"
                  : "cursor-pointer text-gray-700 hover:text-black"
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
