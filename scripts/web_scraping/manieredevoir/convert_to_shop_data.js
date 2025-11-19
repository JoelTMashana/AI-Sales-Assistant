import fs from "fs";

const raw = fs.readFileSync("./final_output.json", "utf8");
const source = JSON.parse(raw);

// Helper: random int for fake reviews
const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

function transformProducts(arr) {
  return arr.map((p) => {
    const numericPrice = Number(p.price.replace(/[^0-9.]/g, ""));
    const id = Number(p.sku.replace(/^\D+/g, "")); // strip non-digits from start

    return {
      title: p.title,
      reviews: randomInt(5, 200),
      price: numericPrice,
      discountedPrice: Number((numericPrice * 0.8).toFixed(2)),
      id: p.id,
      imgs: {
        thumbnails: [p.image, p.image],
        previews: [p.image, p.image],
      },
    };
  });
}

const shopData = transformProducts(source);

// Start from JSON, then strip quotes *only* from keys like "title":
let jsLiteral = JSON.stringify(shopData, null, 2);

// `"title":` -> `title:`
jsLiteral = jsLiteral.replace(/"(\w+)"(?=\s*:)/g, "$1");

// Wrap as an exported constant (TS-style; remove type if you want plain JS)
const output = `export const shopData = ${jsLiteral};
`;

fs.writeFileSync("./shopData.ts", output, "utf8");

console.log("✅ Created shopData.ts with bare keys.");
