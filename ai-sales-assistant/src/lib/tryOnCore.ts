// src/lib/tryOnCore.ts
import OpenAI, { toFile } from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export type TryOnInput = {
  userImage: File;
  garmentImageUrl: string;
  garmentPrompt: string;
};

export async function generateTryOn({
  userImage,
  garmentImageUrl,
  garmentPrompt,
}: TryOnInput) {
  const userFile = await toFile(userImage, "user.png");

  const garmentRes = await fetch(garmentImageUrl);
  if (!garmentRes.ok) {
    const text = await garmentRes.text().catch(() => "");
    console.error(
      "Garment fetch failed",
      garmentRes.status,
      garmentRes.statusText,
      text.slice(0, 200)
    );
    throw new Error(`Failed to fetch garment image: ${garmentRes.status}`);
  }

  const contentType =
    garmentRes.headers.get("content-type") ?? "image/jpeg"; // fallback just in case
  const arrayBuffer = await garmentRes.arrayBuffer();

  // ✅ Tell OpenAI explicitly what mime type this is
  const garmentFile = await toFile(arrayBuffer, "garment", {
    type: contentType,
  });

  const prompt = `
    Create a portrait-oriented full-body studio e-commerce photo of the man from the FIRST reference image.
    Show his entire body from head to shoes with some space above his head.
    Do NOT crop out any part of his head or face.
    Preserve his face, skin tone, beard, haircut and accessories.
    Use the SECOND reference image and this description as the upper-body garment:
    "${garmentPrompt}"
    Dress him in that garment with dark wide-leg trousers and clean sneakers.
    Plain light studio background, straight-on pose.
    DO NOT give pull any of the 6 emotional facial expressions (e.g. Anger, Disgust, Fear, Joy, Sadness, Surprise).
    The facial expression should always be Neutral Expression / Soft Neutral.
    Never base the facial output on the face of the garment model. Only the use the user image as reference.

    Body proportions:
      Assume the user if 6 foot unless told otherwise.
  `.trim();

  const result = await openai.images.edit({
    model: "gpt-image-1",
    prompt,
    image: [userFile, garmentFile],
    size: "1024x1536",
    quality: "medium",
    n: 1,
  });

  const base64 = result.data[0].b64_json!;
  return Buffer.from(base64, "base64");
}
