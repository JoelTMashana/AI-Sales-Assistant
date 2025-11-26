import { NextResponse } from "next/server";
import { generateTryOn } from "@/lib/tryOnCore";
import { cropGarmentTop } from "@/lib/cropGarmentTop";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const userImage = formData.get("userImage");
    const garmentImageUrl = formData.get("garmentImageUrl") as string | null;
    const garmentPrompt = (formData.get("garmentPrompt") as string) ?? "";

    console.log('This is the one that is firing');
      
    try {
      const croppedPath = await cropGarmentTop(garmentImageUrl);
      console.log("Cropped garment stored at:", croppedPath);
    } catch (err) {
      console.error("Cropping failed (non-fatal):", err);
    } 
     
  
    if (!(userImage instanceof File)) {
      return NextResponse.json(
        { error: "userImage file is required" },
        { status: 400 }
      );
    }

    if (!garmentImageUrl) {
      return NextResponse.json(
        { error: "garmentImageUrl is required" },
        { status: 400 }
      );
    }

    const bytes = await generateTryOn({
      userImage,
      garmentImageUrl,
      garmentPrompt,
    });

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
