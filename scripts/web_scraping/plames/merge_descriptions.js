import fs from "fs";

const mergeProductDescriptions = (gender, cat) => {
  const baseFile = `${gender}_${cat}_products.json`;

  if (!fs.existsSync(baseFile)) {
    console.error(`Error: Base products file not found: ${baseFile}`);
    process.exit(1);
  }

  const baseProducts = JSON.parse(fs.readFileSync(baseFile, "utf-8"));
  if (!Array.isArray(baseProducts)) {
    console.error("Error: Base products JSON must be an array.");
    process.exit(1);
  }

  const baseName = baseFile.endsWith(".json") ? baseFile.slice(0, -5) : baseFile;
  const descFile = `${baseName}_with_descriptions.json`;

  if (!fs.existsSync(descFile)) {
    console.error(`Error: Descriptions file not found: ${descFile}`);
    process.exit(1);
  }

  const descriptions = JSON.parse(fs.readFileSync(descFile, "utf-8"));
  const descMap = new Map(
    (Array.isArray(descriptions) ? descriptions : []).map((d) => [String(d.url || "").trim(), String(d.description || "").trim()])
  );

  const merged = baseProducts.map((p) => ({
    ...p,
    description: descMap.get(String(p.url || "").trim()) || p.description || "",
  }));

  const outFile = `${baseName}_merged.json`;
  fs.writeFileSync(outFile, JSON.stringify(merged, null, 2), "utf-8");

  console.log(`Merged ${merged.length} products to ${outFile}`);
  console.log(`Descriptions filled for ${merged.filter((p) => p.description).length}`);
};

mergeProductDescriptions("mens", "trousers-joggers");

