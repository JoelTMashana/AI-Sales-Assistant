// app/api/try-on-gemini/route.ts
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { ObjectId } from "mongodb";
import type { Collection } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { findUserBySessionFromRequest } from "@/lib/auth";
import {
  GarmentValidationServiceError,
  validateGarmentImageWithGemini,
} from "@/lib/vision/server-garment-validator";
import {
  SelfieValidationServiceError,
  validateSelfieImageWithGemini,
} from "@/lib/vision/server-selfie-validator";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

const DEFAULT_WEEKLY_LIMIT = Number(process.env.BETA_TRYON_WEEKLY_LIMIT ?? 10);
const GUEST_TRYON_COOKIE_NAME = "beta_guest_tryon_used";
const GUEST_TRYON_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

type WeeklyCreditsDoc = {
  _id?: ObjectId;
  userId: ObjectId;
  weekKey: string;
  limit: number;
  used: number;
  remaining: number;
  createdAt: Date;
  updatedAt: Date;
};

async function fetchAsBase64(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch image: ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const mimeTypeHeader = res.headers.get("content-type")?.split(";")[0]?.trim();

  return {
    data: buffer.toString("base64"),
    mimeType:
      mimeTypeHeader && mimeTypeHeader.startsWith("image/")
        ? mimeTypeHeader
        : "image/jpeg",
  };
}

const toIsoWeekKey = (date = new Date()) => {
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
};

async function consumeWeeklyTryOnCredit(userId: ObjectId) {
  const client = await clientPromise;
  const db = client.db("store");
  const weeklyCredits = db.collection("weekly_credits") as Collection<WeeklyCreditsDoc>;
  const now = new Date();
  const weekKey = toIsoWeekKey(now);

  await weeklyCredits.updateOne(
    { userId, weekKey },
    {
      $setOnInsert: {
        userId,
        weekKey,
        limit: DEFAULT_WEEKLY_LIMIT,
        used: 0,
        remaining: DEFAULT_WEEKLY_LIMIT,
        createdAt: now,
      },
      $set: {
        updatedAt: now,
      },
    },
    { upsert: true }
  );

  const consumed = await weeklyCredits.findOneAndUpdate(
    {
      userId,
      weekKey,
      remaining: { $gt: 0 },
    },
    {
      $inc: {
        used: 1,
        remaining: -1,
      },
      $set: {
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  if (!consumed) {
    return {
      ok: false,
      weekKey,
      limit: DEFAULT_WEEKLY_LIMIT,
      used: DEFAULT_WEEKLY_LIMIT,
      remaining: 0,
    };
  }

  const limit = typeof consumed.limit === "number" ? consumed.limit : DEFAULT_WEEKLY_LIMIT;
  const used = typeof consumed.used === "number" ? consumed.used : 0;
  const remaining = typeof consumed.remaining === "number" ? consumed.remaining : 0;

  return {
    ok: true,
    weekKey,
    limit,
    used,
    remaining,
  };
}

function withGuestTryOnCookie(response: NextResponse, shouldSetCookie: boolean) {
  if (!shouldSetCookie) return response;

  response.cookies.set({
    name: GUEST_TRYON_COOKIE_NAME,
    value: "1",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_TRYON_COOKIE_MAX_AGE_SECONDS,
  });

  return response;
}

export async function POST(req: NextRequest) {
  let shouldMarkGuestTryOnUsed = false;

  try {
    const formData = await req.formData();

    const userImage = formData.get("userImage");
    const garmentImage = formData.get("garmentImage");
    const garmentImageUrlEntry = formData.get("garmentImageUrl");
    const garmentPrompt =
      (formData.get("garmentPrompt") as string | null) ?? "Clothing item";

    if (
      !(userImage instanceof File) ||
      userImage.size === 0 ||                         
      !userImage.type?.startsWith("image/") // Postman rejects this but real browser passes           
    ) {
      return NextResponse.json(
        { error: "Missing or invalid userImage" },
        { status: 400 }
      );
    }

    const hasGarmentFile =
      garmentImage instanceof File &&
      garmentImage.size > 0 &&
      garmentImage.type?.startsWith("image/");
    const garmentImageUrl =
      typeof garmentImageUrlEntry === "string" ? garmentImageUrlEntry.trim() : "";
    const hasGarmentUrl = garmentImageUrl.length > 0;
    const garmentFile = hasGarmentFile ? (garmentImage as File) : null;

    if (!hasGarmentFile && !hasGarmentUrl) {
      return NextResponse.json(
        { error: "Missing garment image input." },
        { status: 400 }
      );
    }

    if (hasGarmentUrl) {
      const garmentUrlError = validateGarmentUrl(garmentImageUrl);
      if (garmentUrlError) {
        return NextResponse.json(
          { error: garmentUrlError },
          { status: 400 }
        );
      }
    }

    // Storefront/embed try-on uses a product image URL from the catalogue.
    // Beta try-on uploads an arbitrary garment image file and keeps auth/credit gating.
    const isStorefrontTryOn = hasGarmentUrl && !hasGarmentFile;

    let sessionState = null;
    let isAuthenticated = false;

    if (!isStorefrontTryOn) {
      sessionState = await findUserBySessionFromRequest(req);
      isAuthenticated = Boolean(sessionState);
      const guestTryOnAlreadyUsed =
        req.cookies.get(GUEST_TRYON_COOKIE_NAME)?.value === "1";

      if (!isAuthenticated && guestTryOnAlreadyUsed) {
        return NextResponse.json(
          {
            error:
              "You used your guest try-on. Create a free account or log in to unlock 10 free try-ons each week.",
            requiresAuth: true,
          },
          { status: 403 }
        );
      }
    }

    const selfieArrayBuffer = await userImage.arrayBuffer();
    const selfieB64 = Buffer.from(selfieArrayBuffer).toString("base64");
    const selfieMimeType = userImage.type || "image/jpeg";

    const selfieValidation = await validateSelfieImageWithGemini({
      ai,
      mimeType: selfieMimeType,
      data: selfieB64,
    });

    if (!selfieValidation.valid) {
      return NextResponse.json(
        {
          error:
            selfieValidation.errorMessage ||
            "Upload a clear selfie with one visible human face.",
        },
        { status: 400 }
      );
    }

    let garmentB64 = "";
    let garmentMimeType = "image/jpeg";

    if (garmentFile) {
      const garmentArrayBuffer = await garmentFile.arrayBuffer();
      garmentB64 = Buffer.from(garmentArrayBuffer).toString("base64");
      garmentMimeType = garmentFile.type || "image/jpeg";
    } else if (hasGarmentUrl) {
      const garmentImageData = await fetchAsBase64(garmentImageUrl);
      garmentB64 = garmentImageData.data;
      garmentMimeType = garmentImageData.mimeType;
    } else {
      return NextResponse.json(
        { error: "Missing garment image input." },
        { status: 400 }
      );
    }

    const garmentValidation = await validateGarmentImageWithGemini({
      ai,
      mimeType: garmentMimeType,
      data: garmentB64,
      garmentPrompt,
    });

    if (!garmentValidation.valid) {
      return NextResponse.json(
        {
          error:
            garmentValidation.errorMessage ||
            "Upload an outfit image that clearly shows clothing or footwear.",
        },
        { status: 400 }
      );
    }

    if (!isStorefrontTryOn) {
      if (!isAuthenticated) {
        shouldMarkGuestTryOnUsed = true;
      } else {
        const creditState = await consumeWeeklyTryOnCredit(sessionState.user._id);
        if (!creditState.ok) {
          return NextResponse.json(
            {
              error: "No try-on credits left this week.",
              credits: {
                weekKey: creditState.weekKey,
                limit: creditState.limit,
                used: creditState.used,
                remaining: creditState.remaining,
              },
            },
            { status: 403 }
          );
        }
      }
    }

    /**
     * This prompt seems to make sure model looks identical to me
     */

    // const instruction =
    //   "You are an e-commerce fashion retoucher. " +
    //   "Edit the selfie so the person is wearing the garment from the reference image. " +
    //   "Keep the person's facial identity, skin tone and hair exactly the same. " +
    //   "Do not change the face or body type. " +
    //   `Garment description: ${garmentPrompt}.`;

    const instruction = 
    `  
    *** Key terminology ***   
    Subject === the user image
    Garment === Item that you MUST place onto the subject.
    Garment model === human wearing garment that you MUST place on the subject.
    Male === Biological Male / Assigned Male at birth
    Female === Biological Female / Assigned Female at birth

    NEVER use the garment models face as reference in your output.
    ONLY use the subjects face. Your priority is to preserve their identity.

    DO NOT ADD AN 

    STYLE & FRAMING
      Create a portrait-oriented, full-body, studio e-commerce photo.
      Show the subjects entire body from head to shoes, with a little space above their head.
      Do NOT crop any part of the subjects head or face.
    
    SUBJECT & IDENTITY
      The subject is the human from the FIRST reference image.
      Preserve the subjects face, skin tone, beard, haircut.
      Do not preserve accessories from the garment mode, only preserve the user image accessories.

    GARMENT & OUTFIT
      Use the SECOND reference image for the outfit.

      Only If the model is Male or Masculine,
        dress the subject in that garment:
          if its foot wear, dress with dark wide-leg trousers and clean sneakers and a boxy white tee.
          Otherwise already use the full outfit.

    EXPRESSION & FACE RULES
      The facial expression must be Neutral / Soft Neutral
      Do NOT use any of the 6 basic emotional expressions: Anger, Disgust, Fear, Joy, Sadness, Surprise.

    BACKGROUND & POSE
      Plain, light studio background.
      ONLY if the garment model is faced backwards should your copy their pose.
      Otherwise always face forward.
    
    BODY PROPORTIONS 
      Assume the user is 6 feet tall, unless specified otherwise.

    BEAUTFIY
        Apply a soft glam to the users face.
        
        When rendering the user, subtly enhance their existing attractive traits without changing who they are.
        When the subject is female, or feminine:
          If present, gently accentuate:
            Large or almond-shaped eyes, making them bright and defined, framed by clean, well-shaped brows.
            A neat, proportional nose (especially if it’s small, straight, or slightly upturned).
            Full lips with a clear Cupid’s bow and a soft natural gloss; straight, white-looking teeth.
            High or defined cheekbones and a softly feminine jawline (no harsh masculinization).
            Clear, even, luminous skin on face and body with minimal visible texture or discoloration.
            Healthy, well-kept hair (length, texture, and colour matching the reference style) with a smooth, glossy finish.
            A slim, toned silhouette with a defined waist and natural curves where they already exist.
            Overall harmony: youthful, feminine proportions with coherent makeup, grooming, and styling that fit the user’s visible aesthetic.
            Do not invent new features or change bone structure; only polish and slightly amplify what is already visible in the reference image.
            When rendering the user, subtly amplify their existing strengths without changing their identity.
        
        When the subject is male or masculine:
          If present, gently accentuate:
            Deep-set or “hunter” eyes with a clean canthal tilt and defined brows.
            A sharp jawline, strong chin, and good lower-third structure.
            Clear cheekbones, a compact midface, and light hollowing in the cheeks.
            A straight, proportional nose that fits the rest of the face.
            Balanced lips (fuller bottom lip, slight upturn at the corners).
            Clear, even skin tone with healthy contrast and bright eye whites.
            Thick, well-kept hair and any flattering beard or stubble shape.
            Broad shoulders, V-taper torso, athletic but realistic proportions.
            Overall facial symmetry, masculine dimorphism, and harmony of features.
            Do not invent new traits; only enhance what is already visible in the reference image.
        
        Garment hint: ${garmentPrompt}.
        `;


    const contents = [
      { text: instruction },
      {
        inlineData: {
          mimeType: userImage.type || "image/jpeg",
          data: selfieB64,
        },
      },
      {
        inlineData: {
          mimeType: garmentMimeType,
          data: garmentB64,
        },
      },
    ];

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-image-preview", // Nano Banana Pro
      contents,
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((p: any) => p.inlineData);

    if (!imagePart?.inlineData?.data) {
      return withGuestTryOnCookie(
        NextResponse.json(
        { error: "No image returned from try on model" },
        { status: 500 }
        ),
        shouldMarkGuestTryOnUsed
      );
    }

    // Decode base64 back to binary and return as image blob
    const imageBuffer = Buffer.from(imagePart.inlineData.data, "base64");

    return withGuestTryOnCookie(new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        "Content-Type": imagePart.inlineData.mimeType ?? "image/png",
      },
    }), shouldMarkGuestTryOnUsed);

  } catch (err: any) {
      console.error("Try-on error", err);

      let status = 500;
      let message = "Something went wrong with try-on.";

      if (err instanceof SelfieValidationServiceError) {
        return withGuestTryOnCookie(
          NextResponse.json({ error: err.message }, { status: err.status }),
          shouldMarkGuestTryOnUsed
        );
      }

      if (err instanceof GarmentValidationServiceError) {
        return withGuestTryOnCookie(
          NextResponse.json({ error: err.message }, { status: err.status }),
          shouldMarkGuestTryOnUsed
        );
      }

      const rawMessage = String(err?.message ?? "").toLowerCase();

      if (rawMessage.includes("failed to fetch image")) {
        message = "Could not download the garment image. Please check the product image URL.";
      } else if (rawMessage.includes("fetch failed")) {
        message = "Could not reach the garment image server. Please check the product image URL.";
      }

      if (err?.status === 429) {
        status = 429;
        message = "The try-on model is temporarily rate limited. Please try again in a moment.";
      }

      return withGuestTryOnCookie(
        NextResponse.json({ error: message }, { status }),
        shouldMarkGuestTryOnUsed
      );
    }
}


const ALLOWED_IMAGE_HOSTS = (process.env.ALLOWED_IMAGE_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

function validateGarmentUrl(urlStr: string): string | null {
  try {
    const url = new URL(urlStr);

    if (!["http:", "https:"].includes(url.protocol)) {
      return "Garment image URL must use http or https.";
    }

    if (ALLOWED_IMAGE_HOSTS.length > 0 && !ALLOWED_IMAGE_HOSTS.includes(url.hostname)) {
      return "Garment image URL is not from an allowed host.";
    }

    return null;
  } catch {
    return "Garment image URL is not a valid URL.";
  }
}
