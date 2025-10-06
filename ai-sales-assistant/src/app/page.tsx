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
    <main className="flex h-screen">
      {/* Left: Product Grid */}
      <section className="w-3/4 border-r border-gray-300 flex items-center justify-center">
        <div className="text-gray-500 text-xl">Product Grid Area</div>
      </section>

      {/* Right: Chat Interface */}
      <section className="w-1/4 flex items-center justify-center">
        <div className="text-gray-500 text-xl">Chat Interface Area</div>
      </section>
    </main>
  );
}
