"use client";

import { useEffect, useRef, useState } from "react";
import { useAppStore } from "@/lib/store";
import { brandConfig } from "@/config/brand-config";
import { validateSelfieFile } from "@/lib/vision/selfie-validator";

type Product = any;

type AutoSwitchParams = {
  isChatOpen: boolean;
  messages: { sender: string; hidden?: boolean }[];
  lastSearchFromChatAt: number | null;
  hasAutoSwitched: boolean;
  lastAutoSwitchAt: number | null;
};

export const shouldAutoSwitchToShop = ({
  isChatOpen,
  messages,
  lastSearchFromChatAt,
  hasAutoSwitched,
  lastAutoSwitchAt,
}: AutoSwitchParams) => {
  if (!isChatOpen) return false;
  if (!lastSearchFromChatAt) return false;
  if (hasAutoSwitched) return false;
  if (lastAutoSwitchAt === lastSearchFromChatAt) return false;

  const visibleMessages = messages.filter((m) => !m.hidden);
  if (visibleMessages.length < 2) return false;

  const lastMessage = visibleMessages[visibleMessages.length - 1];
  const prevMessage = visibleMessages[visibleMessages.length - 2];
  const isAssistant =
    lastMessage.sender === "AI Assistant" ||
    lastMessage.sender === "Shopping Assistant";

  if (!isAssistant) return false;
  if (prevMessage.sender !== "User") return false;

  return true;
};

export function useShoppingAssistantController() {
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
    setUserImage,
    setToast,
  } = useAppStore();

  const initialLoadRef = useRef(true);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);

  const [viewedProducts, setViewedProducts] = useState<any[]>([]);
  const [tryOnBlob, setTryOnBlob] = useState<Blob | null>(null);
  const [tryOnProduct, setTryOnProduct] = useState<any | null>(null);
  const [isTryOnOverlayOpen, setIsTryOnOverlayOpen] = useState(false);
  const [tryOnCache, setTryOnCache] = useState<Record<string, Blob>>({});
  const [lastSearchFromChatAt, setLastSearchFromChatAt] = useState<number | null>(null);

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const handleTryOnReady = (product: any, blob: Blob) => {
    setTryOnCache((prev) => ({ ...prev, [String(product.id)]: blob }));
    setTryOnProduct(product);
    setTryOnBlob(blob);
    setIsTryOnOverlayOpen(true);
  };

  const handleAttachUserImage = async (file: File) => {
    try {
      const result = await validateSelfieFile(file);

      if (!result.valid) {
        setToast({
          type: "error",
          message: result.message,
        });
        return;
      }

      setUserImage(file);
    } catch (error) {
      console.error("User selfie validation failed:", error);
      setToast({
        type: "error",
        message: "We couldn't verify that selfie right now. Please try again.",
      });
    }
  };

  const handleCloseTryOnOverlay = () => {
    setIsTryOnOverlayOpen(false);
    setTryOnBlob(null);
    setTryOnProduct(null);
  };

  const handleProductClick = (product: any) => {
    const isPhone =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches;

    setViewedProducts((prev) => {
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

    if (isPhone) return;

    setSelectedProduct(product);
    setIsOverlayOpen(true);
  };

  const handleCloseOverlay = () => {
    setIsOverlayOpen(false);
    setSelectedProduct(null);
  };

  const loadInitialProducts = async () => {
    const queries =
      brandConfig.defaultSearchQueries.length > 0
        ? brandConfig.defaultSearchQueries
        : ["jackets", "t-shirts", "trousers"];
    const randomQuery = queries[Math.floor(Math.random() * queries.length)];

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: randomQuery,
          storeId: brandConfig.storeId,
        }),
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
      message: brandConfig.welcomeMessage,
      sentTime: new Date().toISOString(),
      sender: "AI Assistant",
      direction: "incoming",
      position: "single",
    } as const;

    setMessages((prev) => [...prev, welcome]);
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
      setVisibleResults(results);
      setIncomingResults([]);
      setIsTransitioning(false);
      setIsLoading(false);

      gridContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });

      initialLoadRef.current = false;
      return;
    }

    setIncomingResults(results);
    setIsTransitioning(true);

    const timeout = setTimeout(() => {
      setVisibleResults(results);
      setIncomingResults([]);
      setIsTransitioning(false);
      gridContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    }, 600);

    return () => clearTimeout(timeout);
  }, [results, setIncomingResults, setIsLoading, setIsTransitioning, setVisibleResults]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (
        event.origin !==
        "https://eccom-template-demos-5lpg83fcm-joeltmashanas-projects.vercel.app"
      ) {
        return;
      }

      const data = event.data;
      if (!data || data.type !== "CART_UPDATED") return;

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
  }, [setMessages]);

  const sendChat = async (messageOverride?: string) => {
    if (isTryingOn) {
      return;
    }

    const messageText = (messageOverride ?? query).trim();
    if (!messageText) return;

    const userMessage = {
      message: messageText,
      sentTime: "just now",
      sender: "User",
      direction: "outgoing",
      position: "single",
    } as const;

    // build history from a snapshot (avoids stale closure surprises)
    const outgoingHistory = [...useAppStore.getState().messages, userMessage];

    setMessages((prev) => [...prev, userMessage]);
    setQuery("");

    try {
      setIsTyping(true);

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.message,
          history: outgoingHistory,
          storeId: brandConfig.storeId,
          mode,
          productContext: selectedProduct
            ? {
                id: selectedProduct.id,
                title: selectedProduct.title,
                description: selectedProduct.description,
                price: selectedProduct.price,
                color: selectedProduct.option1_value,
                category: selectedProduct.category,
              }
            : null,
          viewedProducts,
          event: "user_message",
        }),
      });

      const data = await res.json();

      const hasResults = Array.isArray(data.results) && data.results.length > 0;
      if (hasResults) {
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
      if (hasResults) setLastSearchFromChatAt(Date.now());
    } catch (err) {
      console.log("Some error: ", err);
    } finally {
      setIsTyping(false);
    }
  };

  const sendItemToBasket = async (productIn: any, quant?: number) => {
    try {
      window.parent.postMessage(
        { type: "ADD_TO_CART", productId: productIn.id, quantity: quant ?? 1 },
        "*"
      );

      const payload = {
        intent: "add_to_cart",
        product: {
          id: productIn.id,
          title: productIn.title,
          description: productIn.description,
          price: productIn.price,
          sku: productIn.sku,
          image: productIn.image,
        },
        quantity: quant,
      };

      await fetch("/api/cart/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const userMessage = {
        message: `Added "${productIn.title}" to basket.`,
        sentTime: "just now",
        sender: "User",
        direction: "outgoing",
        position: "single",
        hidden: true,
      } as const;

      setMessages((prev) => [...prev, userMessage]);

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

  const typingTextByMode: Record<string, string> = {
    search: "Working on your requestâ€¦",
    "try-on": "Working on your requestâ€¦",
  };

  const placeholderByMode: Record<string, string> = {
    search: "What are you looking for?...",
    "try-on": "Upload a clear selfie for try on...",
  };

  return {
    // store state
    results,
    query,
    setQuery,
    messages,
    isLoading,
    isTyping,
    isTryingOn,
    mode,
    setMode,
    setUserImage,
    visibleResults,
    incomingResults,
    isTransitioning,

    // local state
    selectedProduct,
    isOverlayOpen,
    tryOnBlob,
    tryOnProduct,
    isTryOnOverlayOpen,
    tryOnCache,

    // refs
    gridContainerRef,

    // derived UI strings
    typingText: typingTextByMode[mode],
    placeholderText: placeholderByMode[mode],
    lastSearchFromChatAt,

    // handlers
    sendChat,
    sendItemToBasket,
    handleProductClick,
    handleCloseOverlay,
    handleAttachUserImage,
    handleTryOnReady,
    handleCloseTryOnOverlay,
  };
}

