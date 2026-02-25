"use client";

import "../style.css";
import Home from "../page";

export default function EmbedPage() {
  // Minimal wrapper so it behaves nicely in an iframe
  return (
    <div className="w-full h-screen overflow-hidden">
      <Home />
    </div>
  );
}
