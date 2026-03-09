import { GoogleGenAI } from "@google/genai";

const GARMENT_VALIDATION_MODEL =
  process.env.GEMINI_GARMENT_VALIDATION_MODEL ?? "gemini-2.5-flash";

const GARMENT_VALIDATION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "valid",
    "clothingVisible",
    "clothingPrimarySubject",
    "usableReference",
    "apparelOrFootwear",
    "singleLook",
    "reason",
    "errorMessage",
  ],
  properties: {
    valid: { type: "boolean" },
    clothingVisible: { type: "boolean" },
    clothingPrimarySubject: { type: "boolean" },
    usableReference: { type: "boolean" },
    apparelOrFootwear: { type: "boolean" },
    singleLook: { type: "boolean" },
    reason: { type: "string" },
    errorMessage: { type: "string" },
  },
} as const;

export type ServerGarmentValidationResult = {
  valid: boolean;
  clothingVisible: boolean;
  clothingPrimarySubject: boolean;
  usableReference: boolean;
  apparelOrFootwear: boolean;
  singleLook: boolean;
  reason: string;
  errorMessage: string;
};

export class GarmentValidationServiceError extends Error {
  status: number;

  constructor(message: string, status = 503) {
    super(message);
    this.name = "GarmentValidationServiceError";
    this.status = status;
  }
}

function normalizeValidationResult(
  raw: Partial<ServerGarmentValidationResult> | null | undefined
): ServerGarmentValidationResult | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  return {
    valid: raw.valid === true,
    clothingVisible: raw.clothingVisible === true,
    clothingPrimarySubject: raw.clothingPrimarySubject === true,
    usableReference: raw.usableReference === true,
    apparelOrFootwear: raw.apparelOrFootwear === true,
    singleLook: raw.singleLook === true,
    reason: typeof raw.reason === "string" ? raw.reason : "",
    errorMessage:
      typeof raw.errorMessage === "string" ? raw.errorMessage : "",
  };
}

export async function validateGarmentImageWithGemini({
  ai,
  mimeType,
  data,
  garmentPrompt,
}: {
  ai: GoogleGenAI;
  mimeType: string;
  data: string;
  garmentPrompt?: string;
}): Promise<ServerGarmentValidationResult> {
  const promptHint =
    typeof garmentPrompt === "string" && garmentPrompt.trim().length > 0
      ? ` Product hint: ${garmentPrompt.trim()}.`
      : "";

  const response = await ai.models.generateContent({
    model: GARMENT_VALIDATION_MODEL,
    config: {
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: GARMENT_VALIDATION_SCHEMA,
    },
    contents: [
      {
        text:
          "You validate uploaded outfit reference images for a virtual try-on product. " +
          "Return JSON only. " +
          "Mark valid=true only when the image is a usable reference for clothing try-on: " +
          "a real photo or screenshot where apparel or footwear is clearly visible and is the main subject. " +
          "Accept product shots, store screenshots, flat lays, mannequins, and model photos if the clothing or footwear is clearly the focus. " +
          "Reject pets, animals, food, objects, scenery, room photos, selfies, faces-only images, body-only images without visible outfit detail, collages, multiple unrelated products, text-only screenshots, and images where clothing is not the main subject. " +
          "Reject accessory-only references such as bags, jewelry, watches, sunglasses, or hats when no apparel or footwear is clearly shown. " +
          "If invalid, provide a short user-facing errorMessage. " +
          "Use this default errorMessage when unsure: Upload an outfit image that clearly shows clothing or footwear." +
          promptHint,
      },
      {
        inlineData: {
          mimeType,
          data,
        },
      },
    ],
  });

  const rawText = response.text;

  if (!rawText) {
    throw new GarmentValidationServiceError(
      "Outfit validation did not return a response."
    );
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    console.error("Failed to parse Gemini outfit validation response:", error);
    throw new GarmentValidationServiceError(
      "Outfit validation returned an unreadable response."
    );
  }

  const normalized = normalizeValidationResult(
    parsed as Partial<ServerGarmentValidationResult>
  );

  if (!normalized) {
    throw new GarmentValidationServiceError(
      "Outfit validation returned an invalid payload."
    );
  }

  if (!normalized.valid && normalized.errorMessage.trim().length === 0) {
    normalized.errorMessage =
      "Upload an outfit image that clearly shows clothing or footwear.";
  }

  return normalized;
}
