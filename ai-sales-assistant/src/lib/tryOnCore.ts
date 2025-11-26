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

  // Tell OpenAI explicitly what mime type this is
  const garmentFile = await toFile(arrayBuffer, "garment", {
    type: contentType,
  });

  const prompt = `
    Subject === the user image
    Garment === Item that you MUST place onto the subject.
    Garment model === human wearing garment that you MUST place on the subject.

    STYLE & FRAMING
      Create a portrait-oriented, full-body, studio e-commerce photo.
      Show his entire body from head to shoes, with a little space above his head.
      Do NOT crop any part of his head or face.
    
    SUBJECT & IDENTITY
      The subject is the man from the FIRST reference image.
      Preserve the subjects face, skin tone, beard, haircut, and accessories.
      Never change his identity.

    GARMENT & OUTFIT
      Use the SECOND reference image and this description as the upper-body garment: "${garmentPrompt}"
      Dress him in that garment, with dark wide-leg trousers and clean sneakers.
    
    EXPRESSION & FACE RULES
      The facial expression must be Neutral / Soft Neutral
      Do NOT use any of the 6 basic emotional expressions: Anger, Disgust, Fear, Joy, Sadness, Surprise.
      Never base the face or expression on the garment model. Always base on the subject.
      Only use the subject in the FIRST reference image as the facial reference.
      Always ensure the face you output is symmetrical. 

    BACKGROUND & POSE
      Plain, light studio background.
      Straight-on pose, typical fashion e-commerce stance.
    
    BODY PROPORTIONS 
      Assume the user is 6 feet tall, unless specified otherwise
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
