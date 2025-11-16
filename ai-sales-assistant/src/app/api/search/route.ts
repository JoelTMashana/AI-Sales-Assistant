import { NextResponse } from "next/server";
import { searchProductsCore } from "@/lib/searchProductsCore";

// POST /api/search
export async function POST(req) {
  try {
    const { query } = await req.json();

    const data = await searchProductsCore(query);

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error("Search API error:", err);
    return NextResponse.json(
      { error: "Search failed" },
      { status: 500 }
    );
  }
}

