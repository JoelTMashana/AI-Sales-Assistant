
export const ProductOverlay = ({ product, open, onClose }) => {
  if (!open || !product) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center">
      <div className="relative bg-white max-w-5xl w-full max-h-[90vh] rounded-xl overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1"
        >
          ✕
        </button>

        <div className="grid md:grid-cols-2 gap-6 p-6">
          {/* Left: image / carousel */}
          <div className="aspect-[2/3] bg-gray-100">
            <img
              src={product.image || "/placeholder.png"}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Right: details / sizes / AI hints */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">{product.title}</h2>
            <p className="text-lg font-medium">£{product.price}</p>
            {/* size/color selectors + “Ask the assistant about this item” etc. */}
          </div>
        </div>
      </div>
    </div>
  );
};
