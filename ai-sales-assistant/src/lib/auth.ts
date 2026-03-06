import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import type { Collection } from "mongodb";
import clientPromise from "@/lib/mongodb";

export const AUTH_COOKIE_NAME = "beta_session";
export const PASSWORD_MIN_LENGTH = 8;

const SESSION_TTL_DAYS = Number(process.env.AUTH_SESSION_TTL_DAYS ?? 30);
const BCRYPT_ROUNDS = Number(process.env.AUTH_BCRYPT_ROUNDS ?? 12);

type SessionDoc = {
  _id?: ObjectId;
  userId: ObjectId;
  sessionTokenHash: string;
  createdAt: Date;
  expiresAt: Date;
};

type UserDoc = {
  _id: ObjectId;
  email: string;
  emailLower: string;
  passwordHash: string;
  status?: string;
  createdAt: Date;
};

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const isValidEmail = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const hashPassword = async (password: string) => {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
};

export const verifyPassword = async (password: string, passwordHash: string) => {
  return bcrypt.compare(password, passwordHash);
};

export const hashSessionToken = (token: string) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

export const generateSessionToken = () => {
  return crypto.randomBytes(32).toString("base64url");
};

const getSessionExpiry = () => {
  const now = Date.now();
  const ttlMs = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
  return new Date(now + ttlMs);
};

export const setSessionCookie = (
  response: NextResponse,
  token: string,
  expiresAt: Date
) => {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
};

export const clearSessionCookie = (response: NextResponse) => {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
};

export const createSession = async (userId: ObjectId) => {
  const client = await clientPromise;
  const db = client.db("store");
  const sessions = db.collection("sessions") as Collection<SessionDoc>;

  const token = generateSessionToken();
  const sessionTokenHash = hashSessionToken(token);
  const now = new Date();
  const expiresAt = getSessionExpiry();

  await sessions.insertOne({
    userId,
    sessionTokenHash,
    createdAt: now,
    expiresAt,
  });

  return {
    token,
    expiresAt,
  };
};

export const destroySessionByRawToken = async (token: string) => {
  const client = await clientPromise;
  const db = client.db("store");
  const sessions = db.collection("sessions") as Collection<SessionDoc>;
  const sessionTokenHash = hashSessionToken(token);

  await sessions.deleteOne({ sessionTokenHash });
};

export const findUserBySessionFromRequest = async (req: NextRequest) => {
  const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const client = await clientPromise;
  const db = client.db("store");
  const sessions = db.collection("sessions") as Collection<SessionDoc>;
  const users = db.collection("users") as Collection<UserDoc>;
  const sessionTokenHash = hashSessionToken(token);

  const session = await sessions.findOne({ sessionTokenHash });
  if (!session) return null;

  const now = new Date();
  if (session.expiresAt <= now) {
    await sessions.deleteOne({ _id: session._id });
    return null;
  }

  const user = await users.findOne({ _id: session.userId });
  if (!user) {
    await sessions.deleteOne({ _id: session._id });
    return null;
  }

  return {
    user,
    session,
    token,
  };
};
