export type BrandConfig = {
  storeId: string;
  brandId: string;
  brandName: string;
  assistantName: string;
  welcomeMessage: string;
  defaultSearchQueries: string[];
  currencySymbol: string;
  locale: string;
  paymentProviderLabel: string;
  search: {
    categorySynonyms: Record<string, string[]>;
    colorVocabulary: string[];
  };
  embed: {
    iframeUrl: string;
    allowedParentOrigin: string;
  };
};

const DEFAULT_STORE_ID = process.env.NEXT_PUBLIC_STORE_ID || "demo-store";
const DEFAULT_IFRAME_URL =
  process.env.NEXT_PUBLIC_EMBED_IFRAME_URL ||
  "https://ai-sales-assistant-brown.vercel.app/embed";
const DEFAULT_ALLOWED_PARENT_ORIGIN =
  process.env.NEXT_PUBLIC_ALLOWED_PARENT_ORIGIN ||
  "https://eccom-template-demos-5lpg83fcm-joeltmashanas-projects.vercel.app";

export const brandConfig: BrandConfig = {
  storeId: DEFAULT_STORE_ID,
  brandId: "maniere-de-voir",
  brandName: "Maniere De Voir",
  assistantName: "AI Assistant",
  welcomeMessage:
    "Tell me the silhouette, color, or occasion and I'll pull the sharpest pieces for it.",
  defaultSearchQueries: ["jackets", "t-shirts", "trousers"],
  currencySymbol: "GBP",
  locale: "en-GB",
  paymentProviderLabel: "Clearpay",
  search: {
    categorySynonyms: {
      jackets: [
        "jacket",
        "jackets",
        "outerwear",
        "coat",
        "coats",
        "varsity",
        "cardigan",
        "cardigans",
        "bomber",
        "bombers",
        "leather jacket",
        "denim jacket",
        "overshirt",
      ],
      "t-shirts-tops": [
        "tee",
        "tees",
        "t-shirt",
        "t-shirts",
        "t shirt",
        "t shirts",
        "tshirt",
        "tops",
        "top",
        "polo",
        "polos",
        "shirt",
        "shirts",
      ],
      trousers: [
        "trouser",
        "trousers",
        "pants",
        "pant",
        "bottoms",
        "cargo",
        "cargos",
        "tailored trousers",
        "wide leg trousers",
        "pleated trousers",
        "jeans",
        "denim trousers",
        "denim pants",
      ],
    },
    colorVocabulary: [
      "black",
      "white",
      "cream",
      "brown",
      "beige",
      "grey",
      "olive",
      "navy",
      "taupe",
      "mushroom",
      "natural",
      "sage",
      "khaki",
      "red",
      "indigo",
      "marl",
    ],
  },
  embed: {
    iframeUrl: DEFAULT_IFRAME_URL,
    allowedParentOrigin: DEFAULT_ALLOWED_PARENT_ORIGIN,
  },
};
