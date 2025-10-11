import "dotenv/config";
import clientPromise from "../lib/mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";

const embeddings = new OpenAIEmbeddings({
  apiKey: process.env.OPENAI_API_KEY!,
  model: "text-embedding-3-small",
});

const products = [
  {
    slug: "relaxed-fit-t-shirt",
    title: "Relaxed Fit T-Shirt",
    description: "Relaxed fit for effortless, everyday wear\nSoft-touch high cotton blend jersey\nSplit hem and side seams for balanced drape\nRibbed crew neckline for subtle shape retention\nTonal Manière De Voir patch detail",
    category: "T-shirts",
    price: "£60",
    option1_name: "Color",
    value: "White",
    stock: 10,
    image: "https://www.manieredevoir.com/cdn/shop/files/MDV_0032_MDV4.jpg?v=1749435588"
  },
  {
    slug: "relaxed-fit-t-shirt",
    title: "Relaxed Fit T-Shirt",
    description: "Relaxed fit for effortless, everyday wear\nSoft-touch high cotton blend jersey\nSplit hem and side seams for balanced drape\nRibbed crew neckline for subtle shape retention\nTonal Manière De Voir patch detail",
    category: "T-shirts",
    price: "£60",
    option1_name: "Color",
    value: "Taupe",
    stock: 1,
    image: "https://www.manieredevoir.com/cdn/shop/files/MDV_0037_MDV4.jpg?v=1749435577"
  },
  {
    slug: "whipstich-pocket-t-shirt",
    title: "Whipstich Pocket T-shirt",
    description: "Whipstitch Detail on Front Pocket\nRelaxed Fit Silhouette\nClassic Crew Neckline\nHigh-Quality Cotton Jersey Fabric\nTonal Embroidered Manière De Voir Eiffel to Centre Back",
    category: "T-shirts",
    price: "£50",
    option1_name: "Color",
    value: "Black",
    stock: 50,
    image: "https://www.manieredevoir.com/cdn/shop/files/0018_MDV4.jpg?v=1743450851"
  },
  {
    slug: "fur-hooded-jacket",
    title: "Fur Hooded Jacket",
    description: "Crafted from high-quality fur for a soft, elevated finish\nHooded silhouette for added warmth and versatile styling\nFunctional front pockets with leather lining for an added touch\nFinished with a gold Manière De Voir Eiffel zip for a signature touch",
    category: "Jackets",
    price: "£270",
    option1_name: "Color",
    value: "Brown",
    stock: 7,
    image: "https://www.manieredevoir.com/cdn/shop/files/MDV_0147_MDV3.jpg?v=1758584837"
  },
  {
    slug: "wool-blend-varsity-jacket",
    title: "Wool Blend Varsity Jacket",
    description: "Contrast Vegan Leather Sleeves\nFront Snap-Button Fastening with Textured Metallic Buttons\nRelaxed Fit for Layering Comfort\nLong-Sleeve Varsity Jacket Silhouette\nHigh-Quality Wool-Blend Fabric\nSide Slip Pockets\nManière De Voir Bespoke Patchwork Embroidery to Back\nManière De Voir Eiffel Patchwork to Left Sleeve",
    category: "Jackets",
    price: "£250",
    option1_name: "Color",
    value: "Beige",
    stock: 88,
    image: "https://www.manieredevoir.com/cdn/shop/files/09.jpg?v=1742393749"
  },
  {
    slug: "wide-leg-belted-jeans",
    title: "Wide Leg Belted Jeans",
    description: "Wide Leg Silhouette for Directional Volume\nBuilt-In Extended Denim Belt for Layered Styling\nVintage Wash Finish with Tonal Fading\nClassic Five-Pocket Construction with Reinforced Seams\nFull-Length Inseam Designed to Drape or Stack\nManière De Voir Eiffel Debossed on Back Leather Patch",
    category: "Jeans",
    price: "£120",
    option1_name: "Color",
    value: "Blue Wash",
    stock: 5,
    image: "https://www.manieredevoir.com/cdn/shop/files/Mens_E-com_April__0042_MDV5.jpg?v=1758729934"
  },
  {
    slug: "relaxed-fit-jean-grey",
    title: "Relaxed Fit Jean - Washed Grey",
    description: "Straight Leg Fit\n13oz Denim\nCurved Front Pockets\nBack Patch Pockets\nManière De Voir Branded Silver Hardware\nVegan Leather Manière De Voir Branded Patch",
    category: "Jeans",
    price: "£100",
    option1_name: "Color",
    value: "Grey",
    stock: 98,
    image: "https://www.manieredevoir.com/cdn/shop/files/relaxed-fit-jean-washed-grey1.jpg?v=1714550787"
  }
];

(async () => {
  try {
    const client = await clientPromise;
    const db = client.db("store");
    const col = db.collection("products");

    console.log("Deleting old products...");
    await col.deleteMany({}); // Deletes current db - remove if I dont want to delete

    for (const p of products) {
      const [embedding] = await embeddings.embedDocuments([
        `${p.title} ${p.description}`] // This is the embedding space
      );
      await col.insertOne({ ...p, embedding });
    }

  } catch (err) {
    console.error("Error inserting products:", err);
  } finally {
    process.exit(0);
  }
})();
