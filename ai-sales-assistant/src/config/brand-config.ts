export type BrandConfig = {
  brandId: string;
  brandName: string;
  assistantName: string;
  welcomeMessage: string;
  defaultSearchQueries: string[];
  currencySymbol: string;
  locale: string;
  paymentProviderLabel: string;
  embed: {
    iframeUrl: string;
    allowedParentOrigin: string;
  };
};

export const brandConfig: BrandConfig = {
  brandId: "episodes",
  brandName: "The Episodes Project",
  assistantName: "AI Assistant",
  welcomeMessage: "Tell me the look, I'll curate it, then you can try it on.",
  defaultSearchQueries: ["hoodies", "tees", "trousers"],
  currencySymbol: "GBP",
  locale: "en-GB",
  paymentProviderLabel: "Clearpay",
  embed: {
    iframeUrl: "https://ai-sales-assistant-brown.vercel.app/embed",
    allowedParentOrigin:
      "https://eccom-template-demos-5lpg83fcm-joeltmashanas-projects.vercel.app",
  },
};
