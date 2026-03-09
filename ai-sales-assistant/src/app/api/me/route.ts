import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import type { Collection } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { findUserBySessionFromRequest } from "@/lib/auth";

const DEFAULT_WEEKLY_LIMIT = Number(process.env.BETA_TRYON_WEEKLY_LIMIT ?? 10);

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

export async function GET(req: NextRequest) {
  try {
    const sessionState = await findUserBySessionFromRequest(req);
    if (!sessionState) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db("store");
    const weeklyCredits = db.collection("weekly_credits") as Collection<WeeklyCreditsDoc>;

    const now = new Date();
    const weekKey = toIsoWeekKey(now);
    const userId = sessionState.user._id;

    const creditDoc = await weeklyCredits.findOneAndUpdate(
      {
        userId,
        weekKey,
      },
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
      {
        upsert: true,
        returnDocument: "after",
      }
    );

    if (!creditDoc) {
      return NextResponse.json(
        { error: "Unable to load credits." },
        { status: 500 }
      );
    }

    const limit =
      typeof creditDoc.limit === "number" ? creditDoc.limit : DEFAULT_WEEKLY_LIMIT;
    const used = typeof creditDoc.used === "number" ? creditDoc.used : 0;
    const remaining =
      typeof creditDoc.remaining === "number"
        ? creditDoc.remaining
        : Math.max(0, limit - used);

    return NextResponse.json(
      {
        user: {
          id: String(sessionState.user._id),
          email: sessionState.user.email,
          status: sessionState.user.status ?? "active",
        },
        credits: {
          weekKey,
          limit,
          used,
          remaining,
        },
        session: {
          expiresAt: sessionState.session.expiresAt,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[api/me] failed", err);
    return NextResponse.json(
      { error: "Unable to load profile." },
      { status: 500 }
    );
  }
}
