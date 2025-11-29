import { NextResponse } from "next/server";

export async function POST(req: Request) {
    return NextResponse.json(
        { error: "Rate Limit Reached" },
        { status: 429 }
    );
}