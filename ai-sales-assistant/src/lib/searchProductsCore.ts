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

    const { gender, color, maxPrice, categories } = parseFilters(query);
    const filter: any = {storeId: "demo-store"}; // will be dynamic eventually
    
    if (gender) filter.gender = gender;
    if (color) filter.option1_value = color;
    if (maxPrice !== null) filter.price = { $lte: maxPrice };
    if (categories && categories.length > 0) filter.category = { $in: categories };

    const results = await col
      .aggregate([
        {
          $vectorSearch: {
            index: "products_vector_index",
            queryVector,
            path: "embedding",
            numCandidates: 100,
            limit: 18,
            ...(Object.keys(filter).length > 0 && { filter })
          },
        },
        {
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
        }
      ])
      .toArray();
    
      return { results };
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
    const priceMatch = lower.match(/(?:under|below|less than|under £|below £|less than £)\s*£?(\d+)/);
    if (priceMatch && priceMatch[1]) {
      maxPrice = Number(priceMatch[1]);
    }
  
    // --- categories ---
    // Map lots of natural-language words to your canonical category strings
    const categorySynonyms = {
      // canonical : [synonyms/phrases the user might type]
      "jackets": ["jacket", "jackets", "puffer", "bomber", "coat", "parka"],
      "jeans":  ["jeans", "cargo jean", "baggy jean"],
      "t-shirts-tops": ["t shirt", "t-shirt", "tee", "tees", "tee shirt", "t shirts"],
      "footwear": ["shoe", "shoes", "sneaker", "sneakers", "trainer", "trainers", "boot", "boots", "loafer", "loafers"],
    };

    const categorySynonymsMauvias = {
      // canonical : [synonyms/phrases the user might type]
      "jackets": ["jacket", "jackets", "puffer", "bomber", "coat", "parka"],
      "tees": ["t shirt", "t-shirt", "tee", "tees", "tee shirt", "t shirts", "tops"],
      "trousers-joggers": ["trousers", "joggers", "trousers-joggers"],
      "shirts": ["shirts", "shirt"],
      "hoodies-sweatshirts": ["hoodies", "sweatshirts", "hoodie", "hoody", "hoodies-sweatshirts", "sweatshirt"],
      "polo-shirts": ["polo-shirts", "polo", "polos", "polo-shirt"],
      "chinos-1": ["chino", "chinos"],
      "knitwear": ["knitwear"]
    };
  
    const categoriesFound = new Set();
  
    for (const [canonical, synList] of Object.entries(categorySynonymsMauvias)) {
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