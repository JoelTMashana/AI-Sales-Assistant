import { OpenAIEmbeddings } from "@langchain/openai";
import { brandConfig } from "@/config/brand-config";
import clientPromise from "@/lib/mongodb";

const SEARCH_DEBUG_PREFIX = "[searchProductsCore]";
const SEARCH_DEBUG_ENABLED =
  process.env.SEARCH_DEBUG === "true" || process.env.SEARCH_DEBUG === "1";
const DB_NAME = process.env.MONGO_DB_NAME || "store";
const VECTOR_INDEX_NAME =
  process.env.MONGO_VECTOR_INDEX_NAME || "products_vector_index";

const debugLog = (...args: unknown[]) => {
  if (SEARCH_DEBUG_ENABLED) {
    console.log(...args);
  }
};

const buildTraceId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeStoreId = (value: unknown) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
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

const buildVectorSearchStage = ({
  queryVector,
  vectorLimit,
  filter,
}: {
  queryVector: number[];
  vectorLimit: number;
  filter?: Record<string, unknown>;
}) => ({
  $vectorSearch: {
    index: VECTOR_INDEX_NAME,
    queryVector,
    path: "embedding",
    numCandidates: 100,
    limit: vectorLimit,
    ...(filter && Object.keys(filter).length > 0 ? { filter } : {}),
  },
});

const projectionStage = {
  $project: {
    _id: 0,
    storeId: 1,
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
  },
};

type SearchProductsCoreOptions = {
  storeId?: string | null;
};

export async function searchProductsCore(
  query,
  options: SearchProductsCoreOptions = {}
) {
  const traceId = buildTraceId();
  const startedAt = Date.now();
  const resolvedStoreId = normalizeStoreId(options.storeId) ?? brandConfig.storeId;

  debugLog(`${SEARCH_DEBUG_PREFIX} start`, {
    traceId,
    query,
    storeId: resolvedStoreId,
    queryType: typeof query,
    queryLength: typeof query === "string" ? query.length : null,
  });

  if (!query) {
    debugLog(`${SEARCH_DEBUG_PREFIX} early-return empty query`, { traceId });
    return { results: [] };
  }

  const client = await clientPromise;
  const db = client.db(DB_NAME);
  const col = db.collection("products");

  const embeddings = new OpenAIEmbeddings({
    apiKey: process.env.OPENAI_API_KEY!,
    model: "text-embedding-3-small",
  });

  const [queryVector] = await embeddings.embedDocuments([query]);
  const { categories, maxPrice, color, gender } = parseFilters(query, traceId);
  const vectorLimit = 18;

  const requiredFilter: Record<string, unknown> = {};
  const optionalFilter: Record<string, unknown> = {};

  if (resolvedStoreId) {
    requiredFilter.storeId = resolvedStoreId;
  }
  if (gender) {
    requiredFilter.gender = gender;
  }
  if (categories.length > 0) {
    optionalFilter.category = { $in: categories };
  }
  if (maxPrice !== null) {
    optionalFilter.price = { $lte: maxPrice };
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
    optionalFilter.option1_value = { $in: colorVariants };

    debugLog(`${SEARCH_DEBUG_PREFIX} parsed-color-applied-to-db-filter`, {
      traceId,
      parsedColor: color,
      colorVariants,
    });
  }

  const filter = {
    ...requiredFilter,
    ...optionalFilter,
  };

  debugLog(`${SEARCH_DEBUG_PREFIX} db-filter`, {
    traceId,
    dbName: DB_NAME,
    storeId: resolvedStoreId,
    vectorIndexName: VECTOR_INDEX_NAME,
    vectorLimit,
    numCandidates: 100,
    requiredFilter,
    optionalFilter,
    filter,
  });

  const pipeline: any[] = [
    buildVectorSearchStage({
      queryVector,
      vectorLimit,
      filter,
    }),
    projectionStage,
  ];

  debugLog(`${SEARCH_DEBUG_PREFIX} pipeline`, {
    traceId,
    pipeline,
  });

  let results = await col.aggregate(pipeline).toArray();
  let usedRelaxedFallback = false;

  if (results.length === 0 && Object.keys(optionalFilter).length > 0) {
    usedRelaxedFallback = true;

    debugLog(`${SEARCH_DEBUG_PREFIX} filtered-search-relaxed-fallback`, {
      traceId,
      requiredFilter,
      optionalFilter,
    });

    results = await col
      .aggregate([
        buildVectorSearchStage({
          queryVector,
          vectorLimit,
          filter: requiredFilter,
        }),
        projectionStage,
      ])
      .toArray();
  }

  if (SEARCH_DEBUG_ENABLED) {
    const colorBreakdown = summarizeValueCounts(
      results.map((r: any) => r.option1_value)
    );
    const categoryBreakdown = summarizeValueCounts(
      results.map((r: any) => r.category)
    );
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
      usedRelaxedFallback,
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

  let gender = null;
  if (/\bmens?\b|\bmen's\b/.test(lower)) {
    gender = "mens";
  }
  if (/\bwomens?\b|\bwomen's\b|\bfemale\b|\bwoman\b/.test(lower)) {
    gender = "womens";
  }

  const colorVocab = brandConfig.search.colorVocabulary;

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
    lower.match(
      /(?:under|below|less than|up to|max(?:imum)? of)\s*(?:\u00a3|gbp|pounds?)?\s*(\d+(?:\.\d+)?)/
    ) ?? lower.match(/(?:\u00a3|gbp)\s*(\d+(?:\.\d+)?)/);
  if (priceMatch && priceMatch[1]) {
    maxPrice = Number(priceMatch[1]);
  }

  const categorySynonyms = brandConfig.search.categorySynonyms;

  const categoriesFound = new Set();
  const categoryMatches: Array<{ category: string; synonym: string }> = [];

  for (const [canonical, synList] of Object.entries(categorySynonyms)) {
    for (const syn of synList) {
      const escaped = syn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b${escaped}\\b`);
      if (regex.test(lower)) {
        categoriesFound.add(canonical);
        categoryMatches.push({ category: canonical, synonym: syn });
        break;
      }
    }
  }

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
};
