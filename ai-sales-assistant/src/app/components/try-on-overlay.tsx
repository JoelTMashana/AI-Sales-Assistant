// components/try-on-overlay.tsx
import { useEffect, useState } from "react";

export const TryOnOverlay = ({ open, imageBlob, onClose }) => {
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

  if (!open || !imageBlob || !url) return null;

  return (
    <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center">
      {/* key change: inline-flex + w-auto so card hugs content */}
      <div className="relative bg-white rounded-[3px] max-h-[90vh] max-w-[90vw] w-auto inline-flex flex-col shadow-lg/30 fade-in-up">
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

        {/* DISCLAIMER */}
        <div className="pb-4 pt-2 mt-2 text-xs text-gray-500 leading-snug max-w-[80%] self-center text-center border-t">
          AI-generated preview. Fit and colours may vary from the actual product.
        </div>
      </div>
    </div>
  );
};
