import fs from "fs";
import path from "path";
import puppeteer from "puppeteer";

const scrapeDescriptions = async (gender, cat) => {

  const inputFile = `${gender}_${cat}_products.json`;

  if (!fs.existsSync(inputFile)) {
    console.error(`Error: ${inputFile} not found. Run the PLP scraper first or pass a file path as an argument.`);
    process.exit(1);
  }

  let products;
  try {
    products = JSON.parse(fs.readFileSync(inputFile, "utf-8"));
  } catch (e) {
    console.error(`Error: failed to parse ${inputFile} as JSON.`);
    process.exit(1);
  }

  if (!Array.isArray(products) || products.length === 0) {
    console.error(`Error: ${inputFile} must be a non-empty array of products.`);
    process.exit(1);
  }

  const urls = Array.from(new Set(products.map(p => (p && p.url ? String(p.url).trim() : "")).filter(Boolean)));

  if (urls.length === 0) {
    console.error("Error: No valid product URLs found in the input file.");
    process.exit(1);
  }

  console.log(`Loaded ${urls.length} product URLs from ${inputFile}`);

  const results = [];
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  for (const [index, url] of urls.entries()) {
    console.log(`(${index + 1}/${urls.length}) Scraping: ${url}`);

    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });

      await page.waitForSelector("#closetabing + .tabcontent p", { timeout: 15000 });

      const description = await page.$$eval("#closetabing + .tabcontent p", (els) =>
        els.map((el) => el.innerText.trim()).join("\n")
      );

      results.push({ url, description });
      console.log(`Got description (${description.length} chars)`);

    } catch (err) {
      console.log(`Failed to scrape ${url}:`, err.message);
      results.push({ url, description: "" });
    }
  }

  await browser.close();

  const base = inputFile.endsWith(".json") ? inputFile.slice(0, -5) : inputFile;
  const outputFile = `${base}_with_descriptions.json`;
  fs.writeFileSync(outputFile, JSON.stringify(results, null, 2), "utf-8");
  console.log(`\nDone! Saved ${results.length} records to ${outputFile}`);
}

scrapeDescriptions("mens", "t-shirts-tops");
