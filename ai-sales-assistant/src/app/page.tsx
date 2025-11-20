"use client"

import { useRef, useEffect, useState } from "react";
import { useAppStore } from "@/lib/store";
import { MainNavigation } from "./components/main-nav";
import { ProductListingGrid } from "./components/product-listing-grid";
import { ChatSection } from "./components/chat-section";
import { ProductOverlay } from "./components/product-overlay"; // new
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
  } = useAppStore();

  const initialLoadRef = useRef(true);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);

  const handleProductClick = (product: any) => {
    setSelectedProduct(product);
    setIsOverlayOpen(true);
    askAboutProduct(product);
  };

  const handleCloseOverlay = () => {
    setIsOverlayOpen(false);
    setSelectedProduct(null);
  };


const askAboutProduct = async (product: any) => {
  const autoQuestion = `I just opened this product. 
Can you give me a quick overview and anything important about fit, quality, and when you'd wear it?`;

  // Message we add to chat (you can set hidden: true if you don't want to show it)
  const userMessage = {
    message: autoQuestion,
    sentTime: "just now",
    sender: "User",
    direction: "outgoing",
    position: "single",
    hidden: true,
  } as const;

  const historyForApi = [...messages, userMessage];
  setMessages(historyForApi);

  try {
    setIsTyping(true);
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: autoQuestion,
        history: historyForApi,
        mode,
        productContext: {
          title: product.title,
          description: product.description,
          price: product.price,
          color: product.color // option1_value ?
        },
        event: "product_click",
      }),
    });

    const data = await res.json();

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
    } catch (err) {
      console.error("Error asking about product:", err);
    } finally {
      setIsTyping(false);
    }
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
      message: "Welcome",
      sentTime: new Date().toISOString(),
      sender: "AI Assistant",
      direction: "incoming",
      position: "single",
    } as const;
  
    setMessages((prev) => [...prev, welcome]);
  };
  
  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const sendChat = async () => {
    // Add user message to chat
    const userMessage = {
      message: query,
      sentTime: "just now",
      sender: "User",
      direction: "outgoing",
      position: "single",
    } as const;

    setMessages((prev) => [...prev, userMessage]);
    setQuery("");

    try {
        setIsTyping(true);

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            message: query,
            history: messages,
            mode 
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
    shop: "Working on your request…",
    recreate: "Breaking down that look…",
    occasion: "Figuring out the best move for that occasion…",
  };

  const typingText = typingTextByMode[mode];

  const placeholderByMode = {
    shop: "Tell me what you’re looking for…",
    recreate: "Describe the fit you saw…",
    occasion: "What’s the event / setting?",
  };
  
  const placeholderText = placeholderByMode[mode];

  console.log('Visible Results: ', visibleResults);

    return (
    <main className="flex h-screen overflow-hidden">
      {/* LEFT SIDE: NAV + PLP (overlay only lives here) */}
      <div className="flex-1 flex flex-col relative"> {/* Anchors overlay to just this area */}
        <MainNavigation />

        <ProductListingGrid
          isLoading={isLoading}
          isTransitioning={isTransitioning}
          incomingResults={incomingResults}
          visibleResults={visibleResults}
          gridContainerRef={gridContainerRef}
          sendItemToBasket={sendItemToBasket}
          onProductClick={handleProductClick}   // NEW
        />

        {/* Overlay only covers this column, not chat */}
        <ProductOverlay
          open={isOverlayOpen}
          product={selectedProduct}
          onClose={handleCloseOverlay}
        />
      </div>

      {/* RIGHT SIDE: CHAT – should stay fully accessible */}
      <ChatSection
        mode={mode}
        setMode={setMode}
        isTyping={isTyping}
        typingText={typingText}
        messages={messages}
        placeholderText={placeholderText}
        query={query}
        setQuery={setQuery}
        sendChat={sendChat}
      />
    </main>
  );
}
