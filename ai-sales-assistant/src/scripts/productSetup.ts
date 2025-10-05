import "dotenv/config";
import clientPromise from "../lib/mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";

const embeddings = new OpenAIEmbeddings({
  apiKey: process.env.OPENAI_API_KEY!,
  model: "text-embedding-3-small",
});

const products = [
  { title: "Black Hoodie", description: "Soft cotton hoodie for winter.", price: 49.99 },
  { title: "Blue T-Shirt", description: "Lightweight summer tee.", price: 19.99 },
  { title: "Wool Sweater", description: "Cozy knitwear for cold days.", price: 59.99 },
];

(async () => {
  try {
    const client = await clientPromise;
    const db = client.db("store");
    const col = db.collection("products");

    for (const p of products) {
      const [embedding] = await embeddings.embedDocuments([`${p.title} ${p.description}`]);
      await col.insertOne({ ...p, embedding });
    }

  } catch (err) {
    console.error("Error inserting products:", err);
  } finally {
    process.exit(0);
  }
})();
