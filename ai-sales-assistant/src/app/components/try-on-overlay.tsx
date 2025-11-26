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
      <div className="relative bg-white rounded-xl max-h-[90vh] max-w-[90vw] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 text-gray-600 hover:text-black"
        >
          ✕
        </button>

        <div className="flex-1 flex items-center justify-center overflow-auto">
          <img
            src={url}
            alt="Try-on preview"
            className="max-h-[80vh] w-auto max-w-full object-contain"
          />
        </div>
      </div>
    </div>
  );
};
