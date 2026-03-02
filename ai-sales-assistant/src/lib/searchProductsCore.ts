import clientPromise from "@/lib/mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";

export async function searchProductsCore(query) {
    if (!query) {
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
    const { categories, maxPrice } = parseFilters(query);
    const vectorLimit = maxPrice !== null ? 50 : 10;

    const filter: any = {};
    if (categories.length > 0) {
      filter.category = { $in: categories };
    }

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

    const filteredResults =
      maxPrice === null
        ? results.slice(0, 10)
        : results
            .filter((product: any) => {
              const numericPrice = Number(
                String(product?.price ?? "").replace(/[^0-9.]/g, "")
              );
              return Number.isFinite(numericPrice) && numericPrice <= maxPrice;
            })
            .slice(0, 10);

      return { results: filteredResults };
}

const parseFilters = (query) => {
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
      "black","white","blue","navy","grey","gray","green",
      "cream","beige","brown","red", "slate", "charcoal", "truffle",
      "stone", "khaki", "gold", "navy", "pink",  "silver", "orange",
      "tapue", "rust"
    ];
  
    let color = null;
    for (const c of colorVocab) {
      const regex = new RegExp(`\\b${c}\\b`);
      if (regex.test(lower)) {
        color = c;
        break;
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
  
    for (const [canonical, synList] of Object.entries(categorySynonymsEpisodes)) {
      for (const syn of synList) {
        // escape regex special chars in syn
        const escaped = syn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        // word boundary-ish match. For multi-word phrases ("t shirt") we don't use \b inside,
        // but this is good enough for now.
        const regex = new RegExp(`\\b${escaped}\\b`);
        if (regex.test(lower)) {
          categoriesFound.add(canonical);
          break; // no need to keep checking other synonyms of this canonical term
        }
      }
    }
  
    // convert Set -> Array
    const categories = Array.from(categoriesFound);
  
    console.log('Categories found after extraction: ', categories);
  
    return {
      gender,
      color,
      maxPrice,
      categories,
    };
  }

