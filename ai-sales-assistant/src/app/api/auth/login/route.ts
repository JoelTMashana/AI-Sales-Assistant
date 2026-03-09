import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import {
  createSession,
  isValidEmail,
  normalizeEmail,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const emailRaw = String(body?.email ?? "").trim();
    const password = String(body?.password ?? "");

    if (!emailRaw || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (!isValidEmail(emailRaw)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const emailLower = normalizeEmail(emailRaw);
    const client = await clientPromise;
    const db = client.db("store");
    const users = db.collection("users");

    const user = await users.findOne({ emailLower });
    if (!user || typeof user.passwordHash !== "string") {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const session = await createSession(user._id);
    const response = NextResponse.json(
      {
        user: {
          id: String(user._id),
          email: user.email,
        },
      },
      { status: 200 }
    );

    setSessionCookie(response, session.token, session.expiresAt);
    return response;
  } catch (err) {
    console.error("[auth/login] failed", err);
    return NextResponse.json(
      { error: "Unable to log in right now." },
      { status: 500 }
    );
  }
}

