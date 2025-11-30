"use client"

import { useRef, useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { ProductListingGrid } from "./components/product-listing-grid";
import { ChatSection } from "./components/chat-section";
import { ProductOverlay } from "./components/product-overlay";
import { TryOnOverlay } from "./components/try-on-overlay";
import { Toast } from "./components/toast";
import { ModeSwitcher } from "./components/mode-switcher";
import "./style.css";

export default function Home() {
  const {
    results, setResults,
    query, setQuery,
    messages, setMessages,
    visibleResults, setVisibleResults,
    incomingResults, setIncomingResults,
    isTransitioning, setIsTransitioning,
    isLoading, setIsLoading,
    isTyping, setIsTyping,
    mode, setMode,
    isTryingOn,
    setToast,
  } = useAppStore();

  const initialLoadRef = useRef(true);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);

  
  const [viewedProducts, setViewedProducts] = useState<any[]>([]);
  const [tryOnBlob, setTryOnBlob] = useState<Blob | null>(null);
  const [isTryOnOverlayOpen, setIsTryOnOverlayOpen] = useState(false);
  const [tryOnCache, setTryOnCache] = useState<Record<string, Blob>>({});


  // Related to try on

  const handleTryOnReady = (productId: string | number, blob: Blob) => {
  setTryOnCache((prev) => ({
    ...prev,
    [String(productId)]: blob,
  }));

  setTryOnBlob(blob);
  setIsTryOnOverlayOpen(true);
};


  const handleCloseTryOnOverlay = () => {
    setIsTryOnOverlayOpen(false);
    setTryOnBlob(null);
  };


  const handleProductClick = (product: any) => {
    setSelectedProduct(product);
    setIsOverlayOpen(true);

    setViewedProducts((prev) => { // Sets browsing history
      if (prev.find((p) => p.id === product.id)) return prev;
      return [
        ...prev,
        {
          id: product.id,
          title: product.title,
          price: product.price,
          category: product.category,
        },
      ];
    });
  };


  const handleCloseOverlay = () => {
    setIsOverlayOpen(false);
    setSelectedProduct(null);
  };

  useEffect(() => {
      if (results.length === 0) {
        setIsLoading(true);
        loadInitialProducts();
        sendWelcomeMessage();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  useEffect(() => {

    if (results.length === 0) return;

    if (initialLoadRef.current) {
      // ---- FIRST LOAD BEHAVIOUR ----
      setVisibleResults(results);
      setIncomingResults([]);
      setIsTransitioning(false);
  
      setIsLoading(false);
  
      if (gridContainerRef.current) {
        gridContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
  
      initialLoadRef.current = false;
      return;
    }

    // Start fade transition
    setIncomingResults(results);
    setIsTransitioning(true);
  
    const timeout = setTimeout(() => {
      setVisibleResults(results);
      setIncomingResults([]);
      setIsTransitioning(false);

      if (gridContainerRef.current) {
        gridContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 600);

    return () => clearTimeout(timeout);
  }, [results]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.origin !== "https://eccom-template-demos-5lpg83fcm-joeltmashanas-projects.vercel.app") {
        return;
      }

      const data = event.data;

      if (!data || data.type !== "CART_UPDATED") return;

      console.log('Data: ', data);

      setMessages((prev) => [
        ...prev,
        {
          message: `${data.product.title} added to your basket.`,
          sentTime: "just now",
          sender: "AI Assistant",
          direction: "incoming",
          position: "single",
        },
      ]);
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  const loadInitialProducts = async () => {
    const queries = ["t-shirts", "jackets", "jeans", "shoes", "mixed-garment-categories"];
    const randomQuery = queries[Math.floor(Math.random() * queries.length)];
  
    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: randomQuery }),
      });
  
      const data = await res.json();

      if (data.results?.length) {
        setResults(data.results);
      } else {
        console.warn("No initial results found.");
        if (initialLoadRef.current) {
          setIsLoading(false);
          initialLoadRef.current = false;
        }
      }
    } catch (err) {
      console.error("Error fetching initial products:", err);
      if (initialLoadRef.current) {
        setIsLoading(false);
        initialLoadRef.current = false;
      }
    }
  };
  
  
  const sendWelcomeMessage = async () => {

    await sleep(300);
  
   const welcome = {
    message:
      `Hey — I’m your shopping assistant. Tell me what you’re after and I’ll pull options. Turn on Try-On to see how pieces look on you.I can also show you how you’d look in any item if you switch on Try-On mode.`,
    sentTime: new Date().toISOString(),
    sender: "AI Assistant",
    direction: "incoming",
    position: "single",
   } as const;

  
    setMessages((prev) => [...prev, welcome]);
  };
  
  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const sendChat = async () => {

    if (isTryingOn) {
      setToast({
        type: "info",
        message: "Please wait for the try-on to finish before sending a new message.",
      });
      return;
    }

    if (!query.trim()) return;

    // Add user message to chat
    const userMessage = {
      message: query,
      sentTime: "just now",
      sender: "User",
      direction: "outgoing",
      position: "single",
    } as const;

    setMessages((prev) => [...prev, userMessage]);
    const outgoingHistory = [...messages, userMessage];
    setQuery("");

    try {
        setIsTyping(true);

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: query,
            history: outgoingHistory, // or messages, your backend is already handling `message` separately
            mode,
            productContext: selectedProduct
              ? {
                  id: selectedProduct.id,
                  title: selectedProduct.title,
                  description: selectedProduct.description,
                  price: selectedProduct.price,
                  color: selectedProduct.color,
                  category: selectedProduct.category,
                }
              : null,
            viewedProducts, // optional: for later “what are they into?” logic
            event: "user_message",
          }),
        });
        
        const data = await res.json();

        if (data.results && data.results.length > 0) {
          setResults(data.results);
        }

        const delay = 600 + Math.random() * 900;
        await sleep(delay);

        const aiMessage = {
          message: data.reply,
          sentTime: "a moment ago",
          sender: "AI Assistant",
          direction: "incoming",
          position: "single",
        } as const;
        
        setMessages((prev) => [...prev, aiMessage]);

    } catch (err: any) {
        console.log('Some error: ', err);
    } finally {
      setIsTyping(false);
    }
  }

const sendItemToBasket = async (productIn, quant) => {

    try { 

      window.parent.postMessage(
      {
        type: "ADD_TO_CART",
        productId: productIn.id,      // must match shopData id
        quantity: quant ?? 1,
      },
      "*" // tighten this later
      );


      // ** Mock Add to cart where endpoint is called
      const product = {
        intent: "add_to_cart",
        product: {
          id: productIn.id,
          title: productIn.title,
          description: productIn.description,
          price: productIn.price,
          sku: productIn.sku,
          image: productIn.image
        },
        quantity: quant,
      };

      console.log('Product: ', productIn);

      const res = await fetch("/api/cart/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      });

      const json = await res.json();
      console.log("Mock add-to-cart response:", json);
      
       // Add user message to chat
      const userMessage = {
        message: `Added "${productIn.title}" to basket.`,
        sentTime: "just now",
        sender: "User",
        direction: "outgoing",
        position: "single",
        hidden: true
      } as const;

      setMessages((prev) => [...prev, userMessage]);
      // Show typing indicator
      
      setIsTyping(true);

      const delay = 800 + Math.random() * 1000;
      await sleep(delay);

    } catch (err) {
      console.error("Error sending to basket:", err);

      setMessages((prev) => [
        ...prev,
        {
          message: "Hmm, something went wrong while adding that item. Try again?",
          sentTime: "just now",
          sender: "Shopping Assistant",
          direction: "incoming",
          position: "single",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const typingTextByMode = {
    search: "Working on your request…",
    "try-on": "Working on your request…",
    // recreate: "Breaking down that look…",
    // occasion: "Figuring out the best move for that occasion…",
  };

  const typingText = typingTextByMode[mode];

  const placeholderByMode = {
    search: "Tell me what you’re looking for…",
    "try-on": "Upload a clear selfie for try on...",
    // recreate: "Describe the fit you saw…",
    // occasion: "What’s the event / setting?",
  };
  
  const placeholderText = placeholderByMode[mode];

  console.log('Visible Results: ', visibleResults);

return (
  <main  className="
      flex h-screen w-full
      overflow-hidden
      bg-transparent font-sans
      max-w-[2200px] mx-auto px-6
    ">
   
    {/* LEFT SIDE: NAV + PLP INSIDE A CARD */}
    <div className="flex-1 flex items-center justify-center px-4">
      <div
        className="
          flex flex-col relative
          h-[95vh] max-h-[95vh] w-full
          rounded-3xl border border-neutral-200
          bg-white/90 shadow-sm
          overflow-hidden
        "
      >
        <ModeSwitcher mode={mode} setMode={setMode} />
        
        <ProductListingGrid
          isLoading={isLoading}
          isTransitioning={isTransitioning}
          incomingResults={incomingResults}
          visibleResults={visibleResults}
          gridContainerRef={gridContainerRef}
          sendItemToBasket={sendItemToBasket}
          onProductClick={handleProductClick}
          onTryOnReady={handleTryOnReady}
          tryOnCache={tryOnCache}
        />

        {/* Overlays now anchor to this card only */}
        <ProductOverlay
          open={isOverlayOpen}
          product={selectedProduct}
          onClose={handleCloseOverlay}
        />

        <TryOnOverlay
          open={isTryOnOverlayOpen}
          imageBlob={tryOnBlob}
          onClose={handleCloseTryOnOverlay}
        />
      </div>
    </div>

    {/* RIGHT SIDE: CHAT CARD (you already have it styled) */}
    <ChatSection
      isTyping={isTyping}
      typingText={typingText}
      messages={messages}
      placeholderText={placeholderText}
      query={query}
      setQuery={setQuery}
      sendChat={sendChat}
    />

    <Toast />
  </main>
);
}
