import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const parseEnv = (raw) => {
  const result = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;

    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    result[key] = value;
  }
  return result;
};

const loadLocalEnvIfNeeded = () => {
  if (process.env.MONGODB_URI) return;

  const candidates = [
    path.join(projectRoot, ".env.local"),
    path.join(projectRoot, ".env"),
  ];

  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;

    const parsed = parseEnv(fs.readFileSync(envPath, "utf8"));
    if (parsed.MONGODB_URI) {
      process.env.MONGODB_URI = parsed.MONGODB_URI;
      return;
    }
  }
};

const ensureCollection = async (db, name) => {
  const existing = await db
    .listCollections({ name }, { nameOnly: true })
    .toArray();

  if (existing.length > 0) {
    return { name, created: false };
  }

  await db.createCollection(name);
  return { name, created: true };
};

const run = async () => {
  loadLocalEnvIfNeeded();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is missing. Set it in env or .env.local before running."
    );
  }

  const dbName = process.env.MONGO_DB_NAME || "store";
  const client = new MongoClient(uri);
  await client.connect();

  try {
    const db = client.db(dbName);
    const collections = [];

    collections.push(await ensureCollection(db, "users"));
    collections.push(await ensureCollection(db, "sessions"));
    collections.push(await ensureCollection(db, "weekly_credits"));
    collections.push(await ensureCollection(db, "tryon_events"));

    const users = db.collection("users");
    const sessions = db.collection("sessions");
    const weeklyCredits = db.collection("weekly_credits");
    const tryOnEvents = db.collection("tryon_events");

    // Remove legacy store-scoped weekly credits index.
    try {
      await weeklyCredits.dropIndex("uq_weekly_credits_user_store_week");
    } catch {
      // Ignore "index not found" errors to keep script idempotent.
    }

    // Replace legacy non-unique user/week index with unique index.
    try {
      await weeklyCredits.dropIndex("idx_weekly_credits_user_week");
    } catch {
      // Ignore "index not found" errors to keep script idempotent.
    }

    const indexes = [];
    indexes.push({
      collection: "users",
      index: await users.createIndex(
        { emailLower: 1 },
        { unique: true, name: "uq_users_emailLower" }
      ),
    });
    indexes.push({
      collection: "sessions",
      index: await sessions.createIndex(
        { sessionTokenHash: 1 },
        { unique: true, name: "uq_sessions_sessionTokenHash" }
      ),
    });
    indexes.push({
      collection: "sessions",
      index: await sessions.createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0, name: "ttl_sessions_expiresAt" }
      ),
    });
    indexes.push({
      collection: "sessions",
      index: await sessions.createIndex(
        { userId: 1 },
        { name: "idx_sessions_userId" }
      ),
    });
    indexes.push({
      collection: "weekly_credits",
      index: await weeklyCredits.createIndex(
        { userId: 1, weekKey: 1 },
        { unique: true, name: "uq_weekly_credits_user_week" }
      ),
    });
    indexes.push({
      collection: "tryon_events",
      index: await tryOnEvents.createIndex(
        { requestId: 1 },
        { unique: true, name: "uq_tryon_events_requestId" }
      ),
    });
    indexes.push({
      collection: "tryon_events",
      index: await tryOnEvents.createIndex(
        { userId: 1, createdAt: -1 },
        { name: "idx_tryon_events_user_createdAt" }
      ),
    });
    indexes.push({
      collection: "tryon_events",
      index: await tryOnEvents.createIndex(
        { createdAt: 1 },
        { name: "idx_tryon_events_createdAt" }
      ),
    });

    console.log(
      JSON.stringify(
        {
          ok: true,
          database: dbName,
          collections,
          indexes,
        },
        null,
        2
      )
    );
  } finally {
    await client.close();
  }
};

run().catch((error) => {
  console.error("init-beta-schema failed");
  console.error(error);
  process.exit(1);
});
