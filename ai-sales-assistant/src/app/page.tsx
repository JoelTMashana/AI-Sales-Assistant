"use client"

import { useState } from "react";

export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);

  async function handleSearch() {
    const res = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    const data = await res.json();
    setResults(data.results || []);
  }

  // return (
  //   <main className="p-10">
  //     <h1 className="text-2xl font-bold">AI Product Search</h1>
  //     <input
  //       className="border p-2 w-full mt-4"
  //       placeholder="Try: show me something suitable for hot weather"
  //       value={query}
  //       onChange={(e) => setQuery(e.target.value)}
  //     />
  //     <button className="bg-blue-600 text-white p-2 mt-2" onClick={handleSearch}>
  //       Search
  //     </button>

  //     <ul className="mt-6">
  //       {results.map((r, i) => (
  //         <li key={i} className="border-b py-2">
  //           <strong>{r.title}</strong> — ${r.price}
  //           <p className="text-sm text-gray-600">{r.description}</p>
  //         </li>
  //       ))}
  //     </ul>
  //   </main>
  // );

  return (
    <main className="flex h-screen overflow-hidden">
      {/* Left: Product Grid */}
      <section className="w-2/3 border-r border-gray-300 overflow-y-auto">
        <div className="p-6 grid grid-cols-3 gap-4">
          {Array.from({ length: 30 }).map((_, i) => (
            <div
              key={i}
              className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-gray-500"
            >
              Product {i + 1}
            </div>
          ))}
        </div>
      </section>


      {/* Right: Chat Interface */}
      <section className="w-1/3 flex flex-col">
  
  {/* Scrollable message area */}
  <div className="flex-1 overflow-y-auto p-6 space-y-4">
    {Array.from({ length: 20 }).map((_, i) => (
      <div
        key={i}
        className={`p-3 rounded-lg max-w-[80%] ${
          i % 2 === 0 ? "bg-gray-100 self-start" : "bg-blue-100 self-end"
        }`}
      >
        Message {i + 1}
      </div>
    ))}
  </div>

  {/* Input bar fixed at bottom */}
  <div className="border-t border-gray-300 p-1">
    <input
      type="text"
      placeholder="I need some winter clothes"
      className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
    />
  </div>
</section>
    </main>
  );
}
