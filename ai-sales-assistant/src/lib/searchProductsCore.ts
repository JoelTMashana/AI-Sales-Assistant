import clientPromise from "@/lib/mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";

const SEARCH_DEBUG_PREFIX = "[searchProductsCore]";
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

export async function searchProductsCore(query) {
    const traceId = buildTraceId();
    const startedAt = Date.now();
    debugLog(`${SEARCH_DEBUG_PREFIX} start`, {
      traceId,
      query,
      queryType: typeof query,
      queryLength: typeof query === "string" ? query.length : null,
    });

    if (!query) {
        debugLog(`${SEARCH_DEBUG_PREFIX} early-return empty query`, { traceId });
        return { results: [] };
    }

    const client = await clientPromise;
    const db = client.db("store");
    const col = db.collection("products");

    const embeddings = new OpenAIEmbeddings({
      apiKey: process.env.OPENAI_API_KEY!,
      model: "text-embedding-3-small",
    });

    const [queryVector] = await embeddings.embedDocuments([query]);
    const { categories, maxPrice, color } = parseFilters(query, traceId);
    const vectorLimit = 18;

    const filter: any = {};
    if (categories.length > 0) {
      filter.category = { $in: categories };
    }
    if (maxPrice !== null) {
      filter.price = { $lte: maxPrice };
    }
    if (color) {
      const normalizedColor = String(color).trim();
      const colorVariants = Array.from(
        new Set([
          normalizedColor,
          normalizedColor.toLowerCase(),
          normalizedColor.toUpperCase(),
          normalizedColor.charAt(0).toUpperCase() +
            normalizedColor.slice(1).toLowerCase(),
        ])
      );
      filter.option1_value = { $in: colorVariants };

      debugLog(`${SEARCH_DEBUG_PREFIX} parsed-color-applied-to-db-filter`, {
        traceId,
        parsedColor: color,
        colorVariants,
      });
    }

    debugLog(`${SEARCH_DEBUG_PREFIX} db-filter`, {
      traceId,
      vectorLimit,
      numCandidates: 100,
      filter,
    });

    const pipeline: any[] = [
      {
        $vectorSearch: {
          index: "products_vector_index",
          queryVector,
          path: "embedding",
          numCandidates: 100,
          limit: vectorLimit,
          ...(Object.keys(filter).length > 0 && { filter })
        },
      },
    ];

    debugLog(`${SEARCH_DEBUG_PREFIX} pipeline`, {
      traceId,
      pipeline,
    });

    pipeline.push({
      $project: {
        _id: 0,
        id: 1,
        sku: 1,
        slug: 1,
        title: 1,
        description: 1,
        gender: 1,
        category: 1,
        price: 1,
        stock: 1,
        image: 1,
        option1_name: 1,
        option1_value: 1,
        score: { $meta: "vectorSearchScore" },
      }
    });

    const results = await col
      .aggregate(pipeline)
      .toArray();

    if (SEARCH_DEBUG_ENABLED) {
      const colorBreakdown = summarizeValueCounts(results.map((r: any) => r.option1_value));
      const categoryBreakdown = summarizeValueCounts(results.map((r: any) => r.category));
      const exactColorMatches = color
        ? results.filter(
            (r: any) =>
              String(r.option1_value ?? "").trim().toLowerCase() ===
              String(color).trim().toLowerCase()
          ).length
        : null;

      debugLog(`${SEARCH_DEBUG_PREFIX} results`, {
        traceId,
        elapsedMs: Date.now() - startedAt,
        resultCount: results.length,
        parsedColor: color,
        exactColorMatches,
        colorBreakdown: colorBreakdown.slice(0, 12),
        categoryBreakdown: categoryBreakdown.slice(0, 12),
        topResults: results.slice(0, 8).map((r: any) => ({
          id: r.id,
          title: r.title,
          category: r.category,
          color: r.option1_value,
          price: r.price,
          score: r.score,
        })),
      });
    }

      return { results };
}

const parseFilters = (query, traceId = "no-trace-id") => {
    const lower = query.toLowerCase();
  
    // --- gender ---
    // use regex to avoid "men" matching "women"
    let gender = null;
    if (/\bmens?\b|\bmen's\b/.test(lower)) {
      gender = "mens";
    }
    if (/\bwomens?\b|\bwomen's\b|\bfemale\b|\bwoman\b/.test(lower)) {
      gender = "womens";
    }
    

    
    // --- colors ---
    // we COULD allow multiple, but for now let's grab first match
    const colorVocab = [
      "black","white","Ink","navy","grey","blue","glacier",
      "midnight"
    ];
  
    let color = null;
    const matchedColorTerms: string[] = [];
    for (const c of colorVocab) {
      const regex = new RegExp(`\\b${c}\\b`);
      if (regex.test(lower)) {
        matchedColorTerms.push(c);
      }
      if (regex.test(lower) && color === null) {
        color = c;
      }
    }
  
    let maxPrice = null;
    const priceMatch =
      lower.match(/(?:under|below|less than|up to|max(?:imum)? of)\s*(?:\u00a3|gbp|pounds?)?\s*(\d+(?:\.\d+)?)/) ??
      lower.match(/(?:\u00a3|gbp)\s*(\d+(?:\.\d+)?)/);
    if (priceMatch && priceMatch[1]) {
      maxPrice = Number(priceMatch[1]);
    }
  
    // --- categories ---
    // Map lots of natural-language words to your canonical category strings
    const categorySynonymsEpisodes = {
      // canonical category values in Episodes data : synonyms/phrases users may type
      "hoodies": ["hoodie", "hoodies", "hoody", "hooded", "zip up hoodie", "zip-up hoodie", "zip hoodie", "sweatshirt", "sweatshirts"],
      "joggers": ["jogger", "joggers", "sweatpants", "track pants", "trackpant", "trackpants", "bottoms", "trousers"],
      "jackets": ["jacket", "jackets", "puffer", "puffer jacket", "denim jacket", "coat", "outerwear"],
      "long-sleeve": ["long sleeve", "long-sleeve", "long sleeves", "longsleeve", "waffle long sleeve", "knit track jacket"],
      "track top": ["track top", "track-top", "track tops", "track jacket", "nylon track top"],
      "tee": ["tee", "tees", "t", "t-shirt", "t shirt", "t shirts", "tshirt", "t-shirts", "boxy tee", "graphic tee", "top", "tops"],
      "jeans": ["jean", "jeans", "denim", "denim jeans", "baggy jeans", "raw denim jeans"]
    };
  
    const categoriesFound = new Set();
    const categoryMatches: Array<{ category: string; synonym: string }> = [];
  
    for (const [canonical, synList] of Object.entries(categorySynonymsEpisodes)) {
      for (const syn of synList) {
        // escape regex special chars in syn
        const escaped = syn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        // word boundary-ish match. For multi-word phrases ("t shirt") we don't use \b inside,
        // but this is good enough for now.
        const regex = new RegExp(`\\b${escaped}\\b`);
        if (regex.test(lower)) {
          categoriesFound.add(canonical);
          categoryMatches.push({ category: canonical, synonym: syn });
          break; // no need to keep checking other synonyms of this canonical term
        }
      }
    }
  
    // convert Set -> Array
    const categories = Array.from(categoriesFound);

    debugLog(`${SEARCH_DEBUG_PREFIX} parse-filters`, {
      traceId,
      inputQuery: query,
      normalizedQuery: lower,
      detected: {
        gender,
        color,
        matchedColorTerms,
        maxPrice,
        categories,
      },
      categoryMatches,
    });
  
    return {
      gender,
      color,
      maxPrice,
      categories,
    };
  }

