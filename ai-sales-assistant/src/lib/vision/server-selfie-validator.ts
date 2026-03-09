import { GoogleGenAI } from "@google/genai";

const SELFIE_VALIDATION_MODEL =
  process.env.GEMINI_SELFIE_VALIDATION_MODEL ?? "gemini-2.5-flash";

const SELFIE_VALIDATION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "valid",
    "faceCount",
    "isHuman",
    "primarySubjectIsHuman",
    "frontalEnough",
    "heavilyOccluded",
    "realPhoto",
    "reason",
    "errorMessage",
  ],
  properties: {
    valid: { type: "boolean" },
    faceCount: { type: "integer", minimum: 0 },
    isHuman: { type: "boolean" },
    primarySubjectIsHuman: { type: "boolean" },
    frontalEnough: { type: "boolean" },
    heavilyOccluded: { type: "boolean" },
    realPhoto: { type: "boolean" },
    reason: { type: "string" },
    errorMessage: { type: "string" },
  },
} as const;

export type ServerSelfieValidationResult = {
  valid: boolean;
  faceCount: number;
  isHuman: boolean;
  primarySubjectIsHuman: boolean;
  frontalEnough: boolean;
  heavilyOccluded: boolean;
  realPhoto: boolean;
  reason: string;
  errorMessage: string;
};

export class SelfieValidationServiceError extends Error {
  status: number;

  constructor(message: string, status = 503) {
    super(message);
    this.name = "SelfieValidationServiceError";
    this.status = status;
  }
}

function normalizeValidationResult(
  raw: Partial<ServerSelfieValidationResult> | null | undefined
): ServerSelfieValidationResult | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  return {
    valid: raw.valid === true,
    faceCount:
      typeof raw.faceCount === "number" && Number.isFinite(raw.faceCount)
        ? Math.max(0, Math.round(raw.faceCount))
        : 0,
    isHuman: raw.isHuman === true,
    primarySubjectIsHuman: raw.primarySubjectIsHuman === true,
    frontalEnough: raw.frontalEnough === true,
    heavilyOccluded: raw.heavilyOccluded === true,
    realPhoto: raw.realPhoto === true,
    reason: typeof raw.reason === "string" ? raw.reason : "",
    errorMessage:
      typeof raw.errorMessage === "string" ? raw.errorMessage : "",
  };
}

export async function validateSelfieImageWithGemini({
  ai,
  mimeType,
  data,
}: {
  ai: GoogleGenAI;
  mimeType: string;
  data: string;
}): Promise<ServerSelfieValidationResult> {
  const response = await ai.models.generateContent({
    model: SELFIE_VALIDATION_MODEL,
    config: {
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: SELFIE_VALIDATION_SCHEMA,
    },
    contents: [
      {
        text:
          "You validate uploaded selfies for a virtual try-on product. " +
          "Return JSON only. " +
          "Mark valid=true only when the image is a real photo with exactly one clearly visible human face, " +
          "the human is the main subject, the face is frontal or near-frontal enough for identity preservation, " +
          "and the face is not heavily occluded. " +
          "Reject animals, pets, dogs, cats, objects, food, cartoons, mannequins, statues, masks, " +
          "group photos, multiple faces, body-only shots, or images without a clear human face. " +
          "If invalid, provide a short user-facing errorMessage. " +
          "Use this default errorMessage when unsure: Upload a clear selfie with one visible human face.",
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
    throw new SelfieValidationServiceError(
      "Selfie validation did not return a response."
    );
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    console.error("Failed to parse Gemini selfie validation response:", error);
    throw new SelfieValidationServiceError(
      "Selfie validation returned an unreadable response."
    );
  }

  const normalized = normalizeValidationResult(
    parsed as Partial<ServerSelfieValidationResult>
  );

  if (!normalized) {
    throw new SelfieValidationServiceError(
      "Selfie validation returned an invalid payload."
    );
  }

  if (!normalized.valid && normalized.errorMessage.trim().length === 0) {
    normalized.errorMessage = "Upload a clear selfie with one visible human face.";
  }

  return normalized;
}
