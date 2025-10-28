import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";

// POST /api/search
export async function POST(req: Request) {
  
  try {

    const { query } = await req.json();
    if (!query) {
      return NextResponse.json({ error: "Missing 'query' field" }, { status: 400 });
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
    const filter: any = {};
    
    console.log('filters: ');
    console.log('gender: ', gender);
    console.log('maxPrice: ', maxPrice);
    console.log('color: ', color);
    console.log('category', categories);

    if (gender) filter.gender = gender;
    if (color) filter.option1_value = color;
    if (maxPrice !== null) filter.price = { $lte: maxPrice };
    if (categories && categories.length > 0) filter.category = { $in: categories };
  

    console.log('filter object w data: ', filter);

    const results = await col
      .aggregate([
        {
          $vectorSearch: {
            index: "vector_index",
            queryVector,
            path: "embedding",
            numCandidates: 1000,
            limit: 30,
            ...(Object.keys(filter).length > 0 && { filter })
          },
        },
        {
          $project: {
            _id: 0,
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
  
    return NextResponse.json({ results });
  } catch (err: any) {
    console.error("Error in /api/search:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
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
    "cream","beige","brown","red"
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
    "jeans":  ["jeans", "denim", "cargo jean", "baggy jean"],
    "trousers": ["trouser", "trousers", "cargo", "cargos", "chinos", "pants"],
    "t-shirt-tops": ["t shirt", "t-shirt", "tee", "tees", "tee shirt"],
    "footwear": ["shoe", "shoes", "sneaker", "sneakers", "trainer", "trainers", "boot", "boots", "loafer", "loafers"],
  };

  const categoriesFound = new Set();

  for (const [canonical, synList] of Object.entries(categorySynonyms)) {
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

  return {
    gender,
    color,
    maxPrice,
    categories,
  };

}