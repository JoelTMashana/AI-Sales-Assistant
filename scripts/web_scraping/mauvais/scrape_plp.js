import fs from "fs";
import puppeteer from "puppeteer";

// Scrape again but change image to main_main 
// and also add secondary_image

// Everything else remains the same
// Update the mongo py script to match the new fields
// Update mongo inde
const scrapeCategory = async (gender, category) => {
  const g = (gender || "mens").toLowerCase();
  const cat = (category || "tees").toLowerCase();
  const URL = `https://mauvais.co.uk/collections/${cat}`;

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  console.log(`Scraping ${g} / ${cat} from ${URL}`);
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });

  await page.waitForSelector(".prd-List_Items .prd-Card");

  // while (await page.$(".pgn-LoadMore_Link")) {
  //   console.log("Found Load More button, clicking...");
  //   await page.click(".pgn-LoadMore_Link");
  //   await new Promise((r) => setTimeout(r, 5000));
  //   await page.waitForSelector(".prd-List_Items .prd-Card");
  // }

  console.log("All products loaded, scraping...");

  const products = await page.$$eval(
    ".prd-List_Items .prd-Card",
    (items, ctx) => {
      const BASE_URL = "https://mauvais.co.uk";

      return Array.from(items).map((el) => {
        const title = el.querySelector(".prd-Card_Info h3 a")?.innerText.trim() || "";
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const price = el.querySelector(".prd-Card_Info .prd-Price .money")?.innerText.trim() || "";
        const image = el.querySelector(".prd-Card_Image img")?.src || "";
        const stock = Math.floor(Math.random() * 51);
        const lastWord = title.split(" ").slice(-1)[0];
        const color = lastWord.replace(/[^a-zA-Z]/g, "");

        const urlSuffix = el.querySelector(".prd-Card_FauxLink")?.getAttribute("href") || "";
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

scrapeCategory("mens", "trousers-joggers").catch((err) => {
  console.error("Scrape failed:", err?.message || err);
  process.exit(1);
});

