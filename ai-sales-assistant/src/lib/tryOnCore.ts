// lib/tryOnProvider.ts
import OpenAI, { toFile } from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export type TryOnInput = {
  userImage: File;
  garmentImage: File;
  garmentPrompt: string;
};

export async function generateTryOn({ userImage, garmentImage, garmentPrompt }: TryOnInput) {
  const [userFile, garmentFile] = await Promise.all([
    toFile(userImage, "user.png"),
    toFile(garmentImage, "garment.png"),
  ]);

  const prompt = `
        Create a portrait-oriented full-body studio e-commerce photo of the man from the FIRST reference image.
        Show his entire body from head to shoes with some space above his head.
        Do NOT crop out any part of his head or face.
        Preserve his face, skin tone, beard, haircut and accessories.
        Use the SECOND reference image and this description as the upper-body garment:
        "${garmentPrompt}"
        Dress him in that garment with dark wide-leg trousers and clean sneakers.
        Plain light studio background, straight-on pose.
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
