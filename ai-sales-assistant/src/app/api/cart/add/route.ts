import { NextResponse } from "next/server";

export async function POST(req: Request) {
    const data = await req.json();

    console.log('Add to cart data');
    console.log('The Data: ', data);

    return NextResponse.json({ success: true });
}