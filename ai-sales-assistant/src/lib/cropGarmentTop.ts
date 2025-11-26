// lib/cropGarmentTop.ts
import fs from "fs";
import path from "path";
import sharp from "sharp";

export async function cropGarmentTop(imageUrl: string) {
  // 1. Fetch image from URL
  const res = await fetch(imageUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch garment image: ${res.status} ${res.statusText}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  const inputBuffer = Buffer.from(arrayBuffer);

  const image = sharp(inputBuffer);
  const meta = await image.metadata();

  if (!meta.width || !meta.height) {
    throw new Error("Unable to read image dimensions");
  }

  const width = meta.width;
  const height = meta.height;

  // 2. Decide how much to crop from the top
  //    Tune this: 0.25 -> 25%, 0.3 -> 30%, etc.
  const cropTopFraction = 0.28;
  const cropTop = Math.round(height * cropTopFraction);
  const croppedHeight = height - cropTop;

  const cropped = image
    .extract({ left: 0, top: cropTop, width, height: croppedHeight });

  const outputBuffer = await cropped.toBuffer();

  // 3. Save to ./tmp for inspection
  const fileName = `cropped-garment-${Date.now()}.png`;
  const outPath = path.join(process.cwd(), "tmp", fileName);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, outputBuffer);

  console.log("🧵 Cropped garment saved at:", outPath);

  return outPath;
}
