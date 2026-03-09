import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import {
  PASSWORD_MIN_LENGTH,
  createSession,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  setSessionCookie,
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

    if (password.length < PASSWORD_MIN_LENGTH) {
      return NextResponse.json(
        {
          error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`,
        },
        { status: 400 }
      );
    }

    const emailLower = normalizeEmail(emailRaw);
    const client = await clientPromise;
    const db = client.db("store");
    const users = db.collection("users");

    const existing = await users.findOne({ emailLower }, { projection: { _id: 1 } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const now = new Date();
    const insertResult = await users.insertOne({
      email: emailRaw,
      emailLower,
      passwordHash,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    const userId = insertResult.insertedId;
    const session = await createSession(userId);

    const response = NextResponse.json(
      {
        user: {
          id: String(userId),
          email: emailRaw,
        },
      },
      { status: 201 }
    );

    setSessionCookie(response, session.token, session.expiresAt);
    return response;
  } catch (err: any) {
    if (err?.code === 11000) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 }
      );
    }

    console.error("[auth/register] failed", err);
    return NextResponse.json(
      { error: "Unable to register right now." },
      { status: 500 }
    );
  }
}

