// components/product-overlay.tsx
export const ProductOverlay = ({ open, product, onClose }) => {
  if (!open || !product) return null;

  return (
    <div className="absolute inset-0 z-40 bg-black/60 flex items-center justify-center">
      <div className="relative bg-white rounded-xl max-w-3xl w-[80%] max-h-[90vh]">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 text-gray-600 hover:text-black"
        >
          ✕
        </button>
        <div className="">
          <div className="aspect-[2/3] bg-gray-100 flex items-center justify-center">
            <img
              src={product.image || "/placeholder.png"}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
