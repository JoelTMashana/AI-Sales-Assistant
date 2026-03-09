import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  clearSessionCookie,
  destroySessionByRawToken,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    if (token) {
      await destroySessionByRawToken(token);
    }

    const response = NextResponse.json({ success: true }, { status: 200 });
    clearSessionCookie(response);
    return response;
  } catch (err) {
    console.error("[auth/logout] failed", err);
    const response = NextResponse.json(
      { error: "Unable to log out right now." },
      { status: 500 }
    );
    clearSessionCookie(response);
    return response;
  }
}

