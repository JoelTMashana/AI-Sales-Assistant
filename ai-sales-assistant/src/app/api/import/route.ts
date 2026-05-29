// app/api/import/route.ts
import { NextResponse } from "next/server";
import { parse } from "csv-parse/sync";
import clientPromise from "@/lib/mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";

const DB_NAME = process.env.MONGO_DB_NAME || "store";

const expectedHeaders = [
  "slug",
  "title",
  "description",
  "gender",
  "category",
  "price",
  "option1_name",
  "option1_value",
  "stock",
  "image",
  "url",
  "sku",
  "id",
];

// ---- helpers ported from your Python script ----

function cleanTitle(raw: any): string | null {
  if (raw == null) return null;
  // collapse any whitespace (incl. newlines) into a single space
  return String(raw).replace(/\s+/g, " ").trim() || null;
}

function cleanPrice(raw: any): number | null {
  if (raw == null) return null;
  const cleaned = String(raw).replace(/[^\d.]/g, ""); // remove currency + commas
  if (!cleaned) return null;

  let num: number;
  if (cleaned.includes(".")) {
    num = parseFloat(cleaned);
  } else {
    num = parseInt(cleaned, 10);
  }

  return Number.isNaN(num) ? null : num;
}

function cleanStock(raw: any): number | null {
  if (raw == null) return null;
  const num = parseInt(String(raw), 10);
  return Number.isNaN(num) ? null : num;
}

function cleanColor(raw: any): string | null {
  if (raw == null) return null;
  const s = String(raw).trim().toLowerCase();
  return s || null;
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const mode = (formData.get("mode") as string) || "validate"; // "validate" | "import"

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No file uploaded under field 'file'." },
        { status: 400 }
      );
    }

    const csvText = await file.text();

    let records: any[];
    try {
      records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
      });
    } catch (err) {
      console.error("CSV parse error:", err);
      return NextResponse.json(
        { error: "Failed to parse CSV. Check formatting." },
        { status: 400 }
      );
    }

    if (!records.length) {
      return NextResponse.json(
        { error: "CSV appears to be empty." },
        { status: 400 }
      );
    }

    const headersFound = Object.keys(records[0]);
    const missingHeaders = expectedHeaders.filter(
      (h) => !headersFound.includes(h)
    );
    const extraHeaders = headersFound.filter(
      (h) => !expectedHeaders.includes(h)
    );
    const ok = missingHeaders.length === 0;

    const basePayload: any = {
      ok,
      rowCount: records.length,
      headersFound,
      missingHeaders,
      extraHeaders,
      sampleRow: records[0],
    };

    // If we're only validating or headers are wrong, stop here
    if (mode === "validate" || !ok) {
      return NextResponse.json(basePayload);
    }

    // ---------- IMPORT BRANCH (with cleaning + embeddings) ----------

    const storeId = "demo-store"; // TODO: later derive from auth/session

    // 1) Clean fields like the Python script
    const cleanedRecords = records.map((r: any) => {
      const title = cleanTitle(r.title);
      const price = cleanPrice(r.price);
      const stock = cleanStock(r.stock);
      const color = cleanColor(r.option1_value);

      return {
        ...r,
        title,
        price,
        stock,
        option1_value: color,
      };
    });

    // 2) Build embedding text per product (same structure as Python)
    const texts = cleanedRecords.map((product) => {
      const parts = [
        `Title: ${product.title ?? ""}`,
        `Description: ${product.description ?? ""}`,
        `Category: ${product.category ?? ""}`,
        `Color: ${product.option1_value ?? ""}`,
        `Gender: ${product.gender ?? ""}`,
        `Price: £${product.price ?? ""}`,
        `Stock: ${product.stock ?? ""}`,
      ];
      return parts
        .filter((p) => p && p.trim() !== "|")
        .join(" | ")
        .trim();
    });

    // 3) Get embeddings from OpenAI
    const embeddings = new OpenAIEmbeddings({
      apiKey: process.env.OPENAI_API_KEY!,
      model: "text-embedding-3-small", // same as your Python script
    });

    const vectors = await embeddings.embedDocuments(texts);

    // 4) Build Mongo docs with embedding + storeId
    const docs = cleanedRecords.map((product, i) => ({
      storeId,
      slug: product.slug,
      title: product.title,
      description: product.description,
      gender: product.gender,
      category: product.category,
      price: product.price, // number | null
      option1_name: product.option1_name,
      option1_value: product.option1_value,
      stock: product.stock, // number | null
      image: product.image,
      url: product.url,
      sku: product.sku,
      id:
        product.id !== undefined && product.id !== null
          ? Number(product.id)
          : null,
      embedding: vectors[i],
    }));

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const col = db.collection("products");

    // Delete previous catalogue for this store only
    await col.deleteMany({ storeId });

    const insertResult = await col.insertMany(docs);

    return NextResponse.json({
      ...basePayload,
      imported: true,
      insertedCount: insertResult.insertedCount,
    });
  } catch (err) {
    console.error("Unexpected error in /api/import:", err);
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
