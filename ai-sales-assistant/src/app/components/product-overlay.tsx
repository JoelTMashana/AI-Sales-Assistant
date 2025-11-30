// components/product-overlay.tsx
export const ProductOverlay = ({ open, product, onClose }) => {
  if (!open || !product) return null;

  return (
    <div className="absolute inset-0 z-40 bg-black/60 flex items-center justify-center">
      <div className="relative bg-white rounded-xl max-h-[90vh] w-auto max-w-[90vw] flex flex-col">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 text-gray-600 hover:text-black"
        >
          ✕
        </button>

        <div className="flex-1 flex items-center justify-center overflow-auto">
          <img
            src={product.image || "/placeholder.png"}
            alt={product.title}
            className="max-h-[80vh] w-auto max-w-full object-contain rounded-[3px]"
          />
        </div>
      </div>
    </div>
  );
};
