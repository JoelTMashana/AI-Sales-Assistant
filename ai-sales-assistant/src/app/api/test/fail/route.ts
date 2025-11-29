import { NextResponse } from "next/server";

export async function POST(req: Request) {
    return NextResponse.json(
        { error: "No image returned from model" },
        { status: 500 }
    );
}