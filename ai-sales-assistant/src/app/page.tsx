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

    console.log('Results: ', results);
  }

  return (
    <main className="flex h-screen overflow-hidden">
        {/* Left: Product Grid */}
        <section className="w-2/3 border-r border-gray-300 overflow-y-auto">
          <div className="p-6 grid grid-cols-3 gap-4">
            {results.map((r, i) => (
              <div
                key={i}
                className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-gray-500"
              >
                Product {r.title}
              </div>
            ))}
          </div>
        </section>

      {/* Right: Chat Interface */}
      <section className="w-1/3 flex flex-col">
        {/* Scrollable message area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">

        </div>

        {/* Input bar fixed at bottom */}
        <div className="border-t border-gray-300 p-1">
          <input
            type="text"
            placeholder="Try: show me something suitable for hot weather"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />

          <button className="bg-blue-600 text-white p-2 mt-2" onClick={handleSearch}>
            Search
          </button>
        </div>
      </section>
    </main>
  );
}
