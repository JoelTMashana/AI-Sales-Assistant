import fs from "fs";
import puppeteer from "puppeteer";

// Scrape again but change image to main_main 
// and also add secondary_image

// Everything else remains the same
// Update the mongo py script to match the new fields
// Update mongo inde
const scrapeCategory = async (gender, category) => {
  const g = (gender || "mens").toLowerCase();
  const cat = (category || "jackets").toLowerCase();
  const URL = `https://www.manieredevoir.com/collections/${g}-${cat}`;

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  console.log(`Scraping ${g} / ${cat} from ${URL}`);
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });

  await page.waitForSelector(".main-product-row .main-product-item");

  while (await page.$(".collection-load-more-button")) {
    console.log("Found Load More button, clicking...");
    await page.click(".collection-load-more-button");
    await new Promise((r) => setTimeout(r, 5000));
    await page.waitForSelector(".main-product-row .main-product-item");
  }

  console.log("All products loaded, scraping...");

  const products = await page.$$eval(
    ".main-product-row .main-product-item",
    (items, ctx) => {
      const BASE_URL = "https://www.manieredevoir.com";

      return Array.from(items).map((el) => {
        const title = el.querySelector(".main-product-content .main-product-title h5")?.innerText.trim() || "";
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const price = el.querySelector(".main-product-content .main-product-price .product_price_wrap .money")?.innerText.trim() || "";
        const image = el.querySelector(".main-product-image img")?.src || "";
        const stock = Math.floor(Math.random() * 51);
        const lastWord = title.split(" ").slice(-1)[0];
        const color = lastWord.replace(/[^a-zA-Z]/g, "");

        const urlSuffix = el.querySelector(".sizing-deta a")?.getAttribute("href") || "";
        const url = urlSuffix.startsWith("http")  ? urlSuffix : `${BASE_URL}${urlSuffix}`;

        return {
          slug,
          title,
          description: "",
          gender: ctx.gender,
          category: ctx.category,
          price,
          option1_name: "Color",
          option1_value: color,
          stock,
          image,
          url,
        };
      });
    },
    { gender: g, category: cat }
  );

  console.log(`Found ${products.length} products`);
  const filename = `${g}_${cat}_products.json`;
  fs.writeFileSync(filename, JSON.stringify(products, null, 2), "utf-8");

  await browser.close();
  console.log(`Saved ${filename}`);
};

scrapeCategory("mens", "t-shirts-tops").catch((err) => {
  console.error("Scrape failed:", err?.message || err);
  process.exit(1);
});

