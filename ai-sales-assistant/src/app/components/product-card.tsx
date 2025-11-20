import { ShoppingBasket } from "lucide-react";

export const ProductCard = ({ r, sendItemToBasket, onClick }) => {
  return (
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
        <button
          onClick={(e) => {
            e.stopPropagation(); // don’t open overlay
            sendItemToBasket(r, 1);
          }}
          className="cursor-pointer p-1 text-gray-500 hover:text-black transition flex-shrink-0"
        >
          <ShoppingBasket className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
