import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Adjust these paths if your structure is different
const inputPath = path.join(__dirname, "final_output.json");
const outputImagesDir = path.join(__dirname, "..", "public", "images", "products");
const outputDataPath = path.join(__dirname, "shopData.ts");

// Helper: random int for fake reviews
const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

async function main() {
  // 1. Ensure output image directory exists
  await fs.mkdir(outputImagesDir, { recursive: true });

  // 2. Load original data
  const raw = await fs.readFile(inputPath, "utf8");
  const source = JSON.parse(raw);

  const transformed = [];

  for (const p of source) {
    // --- price ---
    const numericPrice = Number(p.price?.replace(/[^0-9.]/g, "") || 0);

    // --- id from SKU ---
    const id = Number(p.sku.replace(/^\D+/g, "")); // "SKU-00001" -> 1

    // --- choose filename for the image ---
    // e.g. "SKU-00001.jpg"
    // (If you want to preserve extension from URL, see note below)
    const defaultExt = ".jpg";
    let ext = defaultExt;
    try {
      const url = new URL(p.image);
      const urlPath = url.pathname; // e.g. /cdn/shop/files/MANF027-060.jpg
      const match = urlPath.match(/\.(jpe?g|png|webp|gif|avif)$/i);
      if (match) ext = match[0];
    } catch {
      // ignore, fall back to .jpg
    }

    const filename = `${p.sku}${ext}`; // e.g. SKU-00001.jpg
    const localFsPath = path.join(outputImagesDir, filename);
    const publicPath = `/images/products/${filename}`;

    // --- download image ---
    try {
      const res = await fetch(p.image);
      if (!res.ok) {
        console.error(`Failed to download ${p.image}: ${res.status}`);
      } else {
        const arrayBuffer = await res.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        await fs.writeFile(localFsPath, buffer);
        console.log(`Saved ${filename}`);
      }
    } catch (err) {
      console.error(`Error fetching ${p.image}:`, err);
    }

    // --- build transformed product object ---
    transformed.push({
      title: p.title,
      reviews: randomInt(5, 200),
      price: numericPrice,
      discountedPrice: Number((numericPrice * 0.8).toFixed(2)),
      id,
      imgs: {
        thumbnails: [publicPath, publicPath],
        previews: [publicPath, publicPath],
      },
    });
  }

  // 3. Stringify as JSON then strip quotes from keys
  let jsLiteral = JSON.stringify(transformed, null, 2);
  // `"title":` -> `title:`
  jsLiteral = jsLiteral.replace(/"(\w+)"(?=\s*:)/g, "$1");

  const output = `export const shopData = ${jsLiteral};
`;

  await fs.writeFile(outputDataPath, output, "utf8");
  console.log(`✅ Done. Images in ${outputImagesDir}, data in ${outputDataPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
