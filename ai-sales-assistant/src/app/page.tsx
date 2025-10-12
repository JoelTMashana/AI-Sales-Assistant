"use client";
import { useState } from "react";
import { useAppStore } from "@/lib/store";
import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import {
  MainContainer,
  ChatContainer,
  MessageList,
  Message,
  MessageInput,
} from "@chatscope/chat-ui-kit-react";
import { ShoppingBasket } from "lucide-react";


/***
 * DO NOT FORGET TO DELETE MONGO AND API KEYS AND REPLACE WITH NEW
 */

export default function Home() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const { results, setResults } = useAppStore();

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
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: query }),
        });
        
        const data = await res.json();

        if (data.results.length) {
          setResults(data.results);
        }

        console.log('Data AI: ', data);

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
    }
  }

  const sendItemToBasket = async (productIn, quant) => {
    try { 
      const res = await fetch("/api/cart/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent: "add_to_cart",
          product: {
            title: productIn.title,
            description: productIn.description,
            price: productIn.price,
          },
          quantity: quant,
        }),
      });
  
      const json = await res.json();
      console.log("Mock add-to-cart response:", json);
    } catch (err) {
      console.error("Error sending to basket:", err);
    }
  };

  console.log('Results: ', results);

  return (
    <main className="flex h-screen overflow-hidden">
      {/* Left: Product Grid */}

      <section className="w-2/3 border-r border-gray-300 overflow-y-auto">
      <div className="p-6 grid grid-cols-3 gap-x-1 gap-y-8">
        {results.map((r, i) => (
          <div
            key={i}
            className="bg-white  overflow-hidden hover:shadow-md transition cursor-pointer"
          >
            {/* Product Image */}
            <div className="aspect-[2/3] bg-gray-100 flex items-center justify-center">
              <img
                src={r.image || "/placeholder.png"} // add placeholder image eventually
                alt={r.title}
                className="object-cover w-full h-full"
              />
            </div>

            {/* Info Row */}
            <div className="flex items-center justify-between px-3 py-2 overflow-hidden">
              {/* Text container */}
              <div className="flex flex-col flex-grow overflow-hidden pr-2">
                <p className="text-sm text-gray-800 truncate">{r.title}</p>
                <p className="text-sm text-gray-500">{r.price}</p>
              </div>

              {/* Basket button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  sendItemToBasket(r, 1);
                }}
                className="cursor-pointer p-1 text-gray-500 hover:text-black transition flex-shrink-0"
              >
                <ShoppingBasket className="w-5 h-5" />
              </button>
            </div>

          </div>
        ))}
      </div>
    </section>

      {/* Right: Chat */}
      <section className="w-1/3 flex flex-col h-screen">
        <div style={{ position: "relative", height: "100%", width: "100%" }}>
          <MainContainer>
            <ChatContainer>
              <MessageList>
                {messages.map((m, i) => (
                  <Message key={i} model={m} />
                ))}
              </MessageList>
              <MessageInput
                placeholder="Type message here"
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
