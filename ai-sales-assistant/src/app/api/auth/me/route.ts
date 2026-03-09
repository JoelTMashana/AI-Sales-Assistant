import { NextRequest, NextResponse } from "next/server";
import { findUserBySessionFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const sessionState = await findUserBySessionFromRequest(req);
    if (!sessionState) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { user, session } = sessionState;
    return NextResponse.json(
      {
        user: {
          id: String(user._id),
          email: user.email,
          status: user.status ?? "active",
          createdAt: user.createdAt,
        },
        session: {
          expiresAt: session.expiresAt,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[auth/me] failed", err);
    return NextResponse.json(
      { error: "Unable to fetch session." },
      { status: 500 }
    );
  }
}

