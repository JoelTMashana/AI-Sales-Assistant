"use client";
import { useState } from "react";
import { useAppStore } from "@/lib/store";

/***
 * DO NOT FORGET TO DELETE MONGO AND API KEYS AND REPLACE WITH NEW
 */

export default function Home() {
  const [query, setQuery] = useState("");
  const { results, setResults } = useAppStore();

  console.log('Results: ', results);

  const sendChat = async () => {
    console.log('sendChat Called!!!!!!');
    try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: query }),
        });
        
        const data = await res.json();
        console.log('LLM response: ', data.reply);
        console.log('Mongo DB Result: ', data.results);
        
        setResults(data.results || []);

    } catch (err: any) {

        console.log('Some error: ', err);
    }
  }

  const sendItemToBasket = async (productIn, quant) => {
    console.log("sendItemToBasket called!");
  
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
  

  return (
    <main className="flex h-screen overflow-hidden">
      {/* Left: Product Grid */}
      <section className="w-2/3 border-r border-gray-300 overflow-y-auto">
      <div className="p-6 grid grid-cols-3 gap-4">
        {results.map((r, i) => (
          <div
            key={i}
            onClick={() => sendItemToBasket(r, 1)} 
            className="aspect-square bg-gray-100 rounded-lg flex flex-col items-center justify-center text-gray-600 hover:bg-gray-200 cursor-pointer transition"
          >
            <p className="font-semibold">{r.title}</p>
            <p className="text-sm text-gray-500">£{r.price}</p>
          </div>
        ))}
      </div>
    </section>

      {/* Right: Chat */}
      <section className="w-1/3 flex flex-col">
        <div className="flex-1 overflow-y-auto p-6 space-y-4" />
        <div className="border-t border-gray-300 p-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask for something..."
            className="w-full border border-gray-300 rounded-lg p-2"
          />
          <button onClick={sendChat} className="bg-blue-600 text-white p-2 mt-2 rounded">
            Send
          </button>
        </div>
      </section>
    </main>
  );
}
