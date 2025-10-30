import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";
import { parseFilters } from "./utils"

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
    
    if (gender) filter.gender = gender;
    if (color) filter.option1_value = color;
    if (maxPrice !== null) filter.price = { $lte: maxPrice };
    if (categories && categories.length > 0) filter.category = { $in: categories };
    
    console.log('Filter: ', filter);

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

