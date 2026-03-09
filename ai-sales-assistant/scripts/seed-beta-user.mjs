import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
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
      if (!process.env.MONGO_DB_NAME && parsed.MONGO_DB_NAME) {
        process.env.MONGO_DB_NAME = parsed.MONGO_DB_NAME;
      }
      if (!process.env.AUTH_BCRYPT_ROUNDS && parsed.AUTH_BCRYPT_ROUNDS) {
        process.env.AUTH_BCRYPT_ROUNDS = parsed.AUTH_BCRYPT_ROUNDS;
      }
      return;
    }
  }
};

const normalizeEmail = (email) => email.trim().toLowerCase();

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

const parseArgs = (argv) => {
  const result = { _: [] };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];

    if (token === "--help" || token === "-h") {
      result.help = true;
      continue;
    }

    if (!token.startsWith("--")) {
      result._.push(token);
      continue;
    }

    const key = token.slice(2);
    const value = argv[i + 1];

    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }

    result[key] = value;
    i += 1;
  }

  return result;
};

const printHelp = () => {
  console.log(`Usage:
  npm run db:seed-beta-user -- --email "admin@test.com" --password "Darkseid123!" --credits 500
  npm run db:seed-beta-user -- "admin@test.com" "Darkseid123!" 500

Options:
  --email     Required. User email to create or update.
  --password  Required. Plaintext password to hash and store.
  --credits   Required. Weekly credit amount to set for the active ISO week.
  --weekKey   Optional. Override the active week key (format YYYY-Www).
`);
};

const run = async () => {
  loadLocalEnvIfNeeded();

  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const email = String(args.email ?? args._[0] ?? "").trim();
  const password = String(args.password ?? args._[1] ?? "");
  const credits = Number(args.credits ?? args._[2]);
  const weekKey = String(args.weekKey ?? toIsoWeekKey()).trim();

  if (!email || !password || !Number.isFinite(credits)) {
    throw new Error("email, password, and credits are required.");
  }

  if (credits < 0) {
    throw new Error("credits must be 0 or greater.");
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is missing. Set it in env or .env.local before running."
    );
  }

  const dbName = process.env.MONGO_DB_NAME || "store";
  const bcryptRounds = Number(process.env.AUTH_BCRYPT_ROUNDS ?? 12);
  const passwordHash = await bcrypt.hash(password, bcryptRounds);
  const emailLower = normalizeEmail(email);
  const now = new Date();

  const client = new MongoClient(uri);
  await client.connect();

  try {
    const db = client.db(dbName);
    const users = db.collection("users");
    const weeklyCredits = db.collection("weekly_credits");

    await users.updateOne(
      { emailLower },
      {
        $set: {
          email,
          emailLower,
          passwordHash,
          status: "active",
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true }
    );

    const user = await users.findOne(
      { emailLower },
      { projection: { _id: 1, email: 1, emailLower: 1, status: 1 } }
    );

    if (!user?._id) {
      throw new Error("User upsert succeeded but user could not be reloaded.");
    }

    await weeklyCredits.updateOne(
      { userId: user._id, weekKey },
      {
        $set: {
          limit: credits,
          used: 0,
          remaining: credits,
          updatedAt: now,
        },
        $setOnInsert: {
          userId: user._id,
          weekKey,
          createdAt: now,
        },
      },
      { upsert: true }
    );

    console.log(
      JSON.stringify(
        {
          ok: true,
          database: dbName,
          user: {
            id: String(user._id),
            email: user.email,
            emailLower: user.emailLower,
            status: user.status ?? "active",
          },
          credits: {
            weekKey,
            limit: credits,
            used: 0,
            remaining: credits,
          },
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
  console.error("seed-beta-user failed");
  console.error(error);
  process.exit(1);
});
