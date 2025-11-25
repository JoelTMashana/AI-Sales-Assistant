// src/app/api/try-on/route.ts
import { NextResponse } from "next/server";
import { generateTryOn } from "@/lib/tryOnCore";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const userImage = formData.get("userImage");
    const garmentImage = formData.get("garmentImage");
    const garmentPrompt = (formData.get("garmentPrompt") as string) ?? "";

    if (!(userImage instanceof File) || !(garmentImage instanceof File)) {
      return NextResponse.json({ error: "Missing files" }, { status: 400 });
    }

    const bytes = await generateTryOn({ userImage, garmentImage, garmentPrompt });
    return new Response(bytes, {
      status: 200,
      headers: { "Content-Type": "image/png" },
    });
  } catch (err: any) {
    console.error("try-on error", err);
    return NextResponse.json(
      { error: err?.message ?? "Failed to generate try-on image" },
      { status: 500 }
    );
  }
}
