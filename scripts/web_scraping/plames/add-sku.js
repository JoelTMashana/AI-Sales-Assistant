import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function addSkus() {
  const filePath = path.join(__dirname, "final_output.json");

  const raw = await fs.readFile(filePath, "utf8");

  let products;
  try {
    products = JSON.parse(raw);
  } catch (err) {
    console.error("Could not parse final_output.json as JSON.");
    console.error("Make sure it contains a JSON array of product objects.");
    process.exit(1);
  }

  const updated = products.map((product, index) => {
    if (product.sku) return product;

    const skuNumber = String(index + 1).padStart(5, "0"); // 00001, 00002...
    const sku = `SKU-${skuNumber}`;

    return {
      ...product,
      sku,
    };
  });

  await fs.writeFile(filePath, JSON.stringify(updated, null, 2), "utf8");

  console.log(
    `Added SKUs to ${updated.length} products and overwrote final_output.json`
  );
}

addSkus().catch((err) => {
  console.error(err);
  process.exit(1);
});
