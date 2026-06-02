import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchProductsCore } from "@/lib/searchProductsCore";

const SEARCH_TOOL_DEBUG_PREFIX = "[chat:tool:searchProducts]";
const SEARCH_DEBUG_ENABLED =
  process.env.SEARCH_DEBUG === "true" || process.env.SEARCH_DEBUG === "1";

const debugLog = (...args: unknown[]) => {
  if (SEARCH_DEBUG_ENABLED) {
    console.log(...args);
  }
};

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

export const createSearchProductsTool = (
  lastSearchResults: unknown[],
  options: { storeId?: string | null } = {}
) => {
  return tool(
    async ({ query }) => {
      const startedAt = Date.now();
      debugLog(`${SEARCH_TOOL_DEBUG_PREFIX} invoke`, {
        query,
        storeId: options.storeId ?? null,
      });

      const data = await searchProductsCore(query, {
        storeId: options.storeId,
      });

      lastSearchResults.splice(
        0,
        lastSearchResults.length,
        ...(data.results || [])
      );

      if (SEARCH_DEBUG_ENABLED) {
        const results = Array.isArray(data.results) ? data.results : [];
        debugLog(`${SEARCH_TOOL_DEBUG_PREFIX} result`, {
          query,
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

      return JSON.stringify(data);
    },
    {
      name: "searchProducts",
      description:
        "Search for clothing items relevant to the user's intent, including direct products or complementary outfit pieces.",
      schema: z.object({
        query: z
          .string()
          .describe(
            "Natural-language shopping query, e.g. 'black jackets', 'cream trousers', or 'tops that go with brown tailoring'."
          ),
      }),
    }
  );
};


