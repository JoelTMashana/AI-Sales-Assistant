"use client"

import { useRef, useState, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import {
  MainContainer,
  ChatContainer,
  MessageList,
  Message,
  MessageInput,
  TypingIndicator 
} from "@chatscope/chat-ui-kit-react";
import {RefreshCcw, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { ProductCard} from "./components/product-card";
import  {LoadingCard }from "./components/loading-card"
import "./style.css";

export default function Home() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const { results, setResults } = useAppStore();
  const [visibleResults, setVisibleResults] = useState(results);
  const [incomingResults, setIncomingResults] = useState<any[]>([]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const initialLoadRef = useRef(true);
  const [mode, setMode] = useState<"shop" | "recreate" | "occasion">("shop"); 

  const gridContainerRef = useRef<HTMLDivElement>(null);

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
      message: "Hi, I’m your Shopping Assistant. I’ve loaded a few items to get us started. You can ask me things like *“show me blue jackets under £100”* or *“find me some winter clothes.”*",
      sentTime: "just now",
      sender: "Shopping Assistant",
      direction: "incoming",
      position: "single",
    };
  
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
    };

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
        };
        
        setMessages((prev) => [...prev, aiMessage]);

    } catch (err: any) {
        console.log('Some error: ', err);
    } finally {
      setIsTyping(false);
    }
  }

const sendItemToBasket = async (productIn, quant) => {
    try { 

      const product = {
        intent: "add_to_cart",
        product: {
          title: productIn.title,
          description: productIn.description,
          price: productIn.price,
        },
        quantity: quant,
      };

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
      };

      setMessages((prev) => [...prev, userMessage]);
      // Show typing indicator
      
      setIsTyping(true);

      const delay = 800 + Math.random() * 1000;
      await sleep(delay);

      const aiMessage = {
        message: `"${productIn.title}" added to your basket. Want me to search for similar pieces?`,
        sentTime: "a moment ago",
        sender: "Shopping Assistant",
        direction: "incoming",
        position: "single",
      };

      setMessages((prev) => [...prev, aiMessage]);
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

  return (
    <main className="flex h-screen overflow-hidden">
      {/* Navigation Bar */}
      <nav
        className={`
          fixed top-0 left-0 w-full flex justify-between items-center px-4 py-4 
          bg-white/70 backdrop-blur-sm border-b border-gray-200 z-50 
          transition-opacity duration-300
          opacity-0 hover:opacity-100
        `}
      >
        {/* Refresh */}
        <button
          onClick={() => window.location.reload()}
          className="text-gray-500 hover:text-black transition"
        >
          <RefreshCcw className="w-5 h-5" />
        </button>

        {/* Close */}
        <button
          onClick={() => console.log("close pressed")}
          className="text-gray-500 hover:text-black transition"
        >
          <X className="w-7 h-7" />
        </button>
      </nav>

      {/* Left: Product Grid */}

    <section className="w-[75%] overflow-y-auto" ref={gridContainerRef}>
      {/* Loading state */}
      {isLoading ? (
        <div
          className="
            p-6 grid grid-cols-3 gap-x-1 gap-y-8
            animate-fadeIn
          "
        >
          {Array.from({ length: 9 }).map((_, i) => (
            <LoadingCard key={i} />
          ))}
        </div>
      ) : (
        <>
          {/* Current visible grid */}
          <div
            className={`
              p-6 grid grid-cols-3 gap-x-1 gap-y-8
              transition-opacity duration-500 ease-in-out
              ${isTransitioning ? "opacity-0" : "opacity-100"}
            `}
          >
            {visibleResults.map((r, i) => (
              <ProductCard key={i} r={r} sendItemToBasket={sendItemToBasket} />
            ))}
          </div>

          {/* Incoming new grid */}
          {isTransitioning && (
            <div
              className={`
                p-6 grid grid-cols-3 gap-x-1 gap-y-8
                transition-opacity duration-500 ease-in-out
                opacity-0 animate-fadeIn
              `}
              style={{ animationDelay: "200ms" }}
            >
              {incomingResults.map((r, i) => (
                <ProductCard key={i} r={r} sendItemToBasket={sendItemToBasket} />
              ))}
            </div>
          )}
        </>
        )}
      </section>


      {/* Right: Chat */}
      <section className="w-[25%] flex flex-col h-screen">

        <div className="z-10 ml-6 mt-17">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "shop" | "recreate" | "occasion")}
            className="text-xs rounded-md border px-2 py-1 bg-white"
          >
            <option value="shop">Shop</option>
            <option value="recreate">Recreate</option>
            <option value="occasion">Occasion</option>
          </select>
        </div>

        <div style={{ position: "relative", height: "100%", width: "100%" }}>
          <MainContainer>
            <ChatContainer>         
            <MessageList
              typingIndicator={
                isTyping ? <TypingIndicator content={typingText} /> : null
              }
              autoScrollToBottom
            >
              {messages
              .filter((m) => !m.hidden)
              .map((m, i) => {
                const isLatest =
                i === messages.length - 1 &&
                (m.sender === "Shopping Assistant" || m.sender === "AI Assistant");
                return (
                  <Message key={i} model={m}>
                    <Message.CustomContent>
                      <div
                        className={`markdown-compact text-gray-800 leading-snug ${
                          isLatest ? "fade-in-up" : ""
                        }`}
                      >
                        <ReactMarkdown>{m.message}</ReactMarkdown>
                      </div>
                    </Message.CustomContent>
                  </Message>
                );
              })}

              </MessageList>
              <MessageInput
                placeholder={placeholderText}
                value={query}
                onChange={(val) => setQuery(val)}
                onSend={sendChat}
                attachButton={false}
                sendButton={false}
              />
            </ChatContainer>
          </MainContainer>
        </div>
      </section>
    </main>
  );
}
