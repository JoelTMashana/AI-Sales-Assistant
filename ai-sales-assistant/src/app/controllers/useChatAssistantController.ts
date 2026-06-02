"use client";

import { useEffect, useState } from "react";
import { brandConfig } from "@/config/brand-config";

type ChatMessage = {
  message: string;
  sentTime: string;
  sender: string;
  direction: "incoming" | "outgoing";
  position: "single" | "first" | "last" | "normal";
  hidden?: boolean;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function useChatAssistantController() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [, setAttachedImage] = useState<File | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setMessages((prev) => {
        if (prev.length > 0) return prev;
        return [
          ...prev,
          {
            message: brandConfig.welcomeMessage,
            sentTime: new Date().toISOString(),
            sender: "AI Assistant",
            direction: "incoming",
            position: "single",
          },
        ];
      });
    }, 300);

    return () => window.clearTimeout(timeout);
  }, []);

  const sendChat = async (messageOverride?: string) => {
    const messageText = (messageOverride ?? query).trim();
    if (!messageText) return;

    const userMessage: ChatMessage = {
      message: messageText,
      sentTime: "just now",
      sender: "User",
      direction: "outgoing",
      position: "single",
    };

    const outgoingHistory = [...messages, userMessage];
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
        }),
      });

      const data = await res.json();
      await sleep(600 + Math.random() * 900);

      const aiMessage: ChatMessage = {
        message: data.reply,
        sentTime: "a moment ago",
        sender: "AI Assistant",
        direction: "incoming",
        position: "single",
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      console.error("Error sending chat:", err);
      setMessages((prev) => [
        ...prev,
        {
          message: "Something went wrong. Please try again.",
          sentTime: "just now",
          sender: "AI Assistant",
          direction: "incoming",
          position: "single",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleAttachImage = (file: File) => {
    setAttachedImage(file);
  };

  return {
    isTyping,
    messages,
    query,
    setQuery,
    sendChat,
    handleAttachImage,
    placeholderText: "What are you looking for?...",
  };
}
