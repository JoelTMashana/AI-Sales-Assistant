// components/try-on-overlay.tsx
import { useEffect, useState } from "react";

export const TryOnOverlay = ({ open, imageBlob, onClose, product, onAddToCart }) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageBlob) {
      setUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(imageBlob);
    setUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [imageBlob]);

  if (!open || !imageBlob || !url || !product) return null;

  return (
    <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center">
      {/* key change: inline-flex + w-auto so card hugs content */}
      <div className="relative bg-white rounded-[3px] max-h-[90vh] max-w-[90vw] w-auto inline-flex flex-col shadow-lg/30 fade-up">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 text-gray-600 hover:text-black"
        >
          ✕
        </button>

        {/* IMAGE AREA */}
        <div className="flex-1 flex items-center justify-center overflow-auto">
          <img
            src={url}
            alt="Try-on preview"
            className="max-h-[80vh] w-auto max-w-full object-contain rounded-t-[3px]"
          />
        </div>

        <div className="px-4 pb-4 pt-3 border-t">
          <div className="flex items-start justify-between gap-3 mb-2">
            <p className="text-sm text-gray-800 tracking-wide capitalize">{product.title}</p>
            <p className="text-sm font-semibold text-black-800 whitespace-nowrap">£{product.price}</p>
          </div>

          <button
            onClick={() => onAddToCart?.(product, 1)}
            className="w-full rounded-md bg-black px-3 py-2 text-xs font-medium text-white transition hover:bg-gray-900"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
};
