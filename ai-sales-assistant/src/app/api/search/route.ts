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

    const { gender, color, maxPrice } = parseFilters(query); 
    const filter: any = {};
    
    console.log('filters: ');
    console.log('gender: ', gender);
    console.log('maxPrice: ', maxPrice);
    console.log('color: ', color);

    if (gender) filter.gender = gender;
    if (color) filter.option1_value = color;
    if (maxPrice) filter.price = { $lte: maxPrice };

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

  // gender
  let gender = null;
  if (lower.includes("men")) gender = "mens";
  if (lower.includes("women") || lower.includes("woman") || lower.includes("female")) gender = "womens";

  //colors
  const colors = ["black", "white", "blue", "navy", "grey", "gray", "green", "cream", "beige", "brown", "red"];
  let color = null;
  for (const c of colors) {
    if (lower.includes(c)) {
      console.log('Colour detected in the loop: ', c);
      color = c;
      break;
    }
  }

  let maxPrice = null;
  const priceMatch = lower.match(/(?:under|below|less than|under £|below £|less than £)\s*£?(\d+)/);
  if (priceMatch && priceMatch[1]) {
    maxPrice = Number(priceMatch[1]);
  }

  return { gender, color, maxPrice };
}