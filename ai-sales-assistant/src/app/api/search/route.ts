import { NextResponse } from "next/server";
import { searchProductsCore } from "@/lib/searchProductsCore";

const SEARCH_ROUTE_DEBUG_PREFIX = "[api/search]";
const SEARCH_DEBUG_ENABLED =
  process.env.SEARCH_DEBUG === "true" || process.env.SEARCH_DEBUG === "1";

const debugLog = (...args: unknown[]) => {
  if (SEARCH_DEBUG_ENABLED) {
    console.log(...args);
  }
};

const buildTraceId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const summarizeValueCounts = (values: unknown[]) => {
  const counts: Record<string, number> = {};
  for (const raw of values) {
    const key = String(raw ?? "").trim().toLowerCase() || "<empty>";
    counts[key] = (counts[key] ?? 0) + 1;
  }

  return Object.entries(counts)
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
};

// POST /api/search
export async function POST(req) {
  const traceId = buildTraceId();
  const startedAt = Date.now();

  try {
    const { query, storeId } = await req.json();
    debugLog(`${SEARCH_ROUTE_DEBUG_PREFIX} request`, {
      traceId,
      query,
      storeId,
      queryType: typeof query,
      queryLength: typeof query === "string" ? query.length : null,
    });

    const data = await searchProductsCore(query, { storeId });
    if (SEARCH_DEBUG_ENABLED) {
      const results = Array.isArray(data?.results) ? data.results : [];
      debugLog(`${SEARCH_ROUTE_DEBUG_PREFIX} response`, {
        traceId,
        elapsedMs: Date.now() - startedAt,
        count: results.length,
        colorBreakdown: summarizeValueCounts(
          results.map((r: any) => r?.option1_value)
        ).slice(0, 10),
        categoryBreakdown: summarizeValueCounts(
          results.map((r: any) => r?.category)
        ).slice(0, 10),
        topResults: results.slice(0, 6).map((r: any) => ({
          id: r?.id,
          title: r?.title,
          category: r?.category,
          color: r?.option1_value,
          price: r?.price,
          score: r?.score,
        })),
      });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error(`${SEARCH_ROUTE_DEBUG_PREFIX} error`, { traceId, err });
    return NextResponse.json(
      { error: "Search failed" },
      { status: 500 }
    );
  }
}

