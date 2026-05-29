import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const DEFAULT_DB_NAME = "store";
const DEFAULT_COLLECTION_NAME = "products";
const DEFAULT_INDEX_NAME = "products_vector_index";
const DEFAULT_DIMENSIONS = 1536;
const DEFAULT_TIMEOUT_MS = 120000;
const DEFAULT_POLL_MS = 5000;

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

const loadLocalEnv = () => {
  const candidates = [
    path.join(projectRoot, ".env.local"),
    path.join(projectRoot, ".env"),
  ];

  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;

    const parsed = parseEnv(fs.readFileSync(envPath, "utf8"));
    const assignIfMissing = (key) => {
      if (!process.env[key] && parsed[key]) {
        process.env[key] = parsed[key];
      }
    };

    assignIfMissing("MONGODB_URI");
    assignIfMissing("MONGO_DB_NAME");
    assignIfMissing("MONGO_VECTOR_INDEX_NAME");
    assignIfMissing("MONGO_VECTOR_DIMENSIONS");
  }
};

const parseArgs = (argv) => {
  const result = {
    update: false,
    wait: true,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];

    if (token === "--help" || token === "-h") {
      result.help = true;
      continue;
    }

    if (token === "--update") {
      result.update = true;
      continue;
    }

    if (token === "--no-wait") {
      result.wait = false;
      continue;
    }

    if (!token.startsWith("--")) {
      throw new Error(`Unexpected argument: ${token}`);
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
  npm run db:init-product-index
  npm run db:init-product-index -- --update
  npm run db:init-product-index -- --name custom_index_name --dimensions 1536

Options:
  --update       Replace the existing index definition if the index already exists.
  --no-wait      Return immediately after create/update instead of polling Atlas.
  --name         Override the index name. Defaults to MONGO_VECTOR_INDEX_NAME or products_vector_index.
  --collection   Override the collection name. Defaults to products.
  --dimensions   Override embedding dimensions. Defaults to 1536.
  --timeoutMs    Max time to wait for Atlas to report the index as queryable. Defaults to 120000.
  --pollMs       Poll interval while waiting for the index to become queryable. Defaults to 5000.
`);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const buildDefinition = (dimensions) => ({
  fields: [
    {
      type: "vector",
      path: "embedding",
      numDimensions: dimensions,
      similarity: "cosine",
    },
    { type: "filter", path: "category" },
    { type: "filter", path: "price" },
    { type: "filter", path: "option1_value" },
    { type: "filter", path: "storeId" },
    { type: "filter", path: "gender" },
  ],
});

const toPositiveNumber = (value, label) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive number.`);
  }

  return parsed;
};

const loadIndex = async (collection, indexName) => {
  const matches = await collection.listSearchIndexes(indexName).toArray();
  return matches[0] ?? null;
};

const summarizeIndex = (index) => {
  if (!index) {
    return null;
  }

  return {
    name: index.name ?? null,
    type: index.type ?? null,
    status: index.status ?? null,
    queryable: index.queryable ?? null,
    latestDefinitionVersion: index.latestDefinitionVersion?.version ?? null,
  };
};

const waitForQueryable = async (collection, indexName, timeoutMs, pollMs) => {
  const deadline = Date.now() + timeoutMs;
  let current = await loadIndex(collection, indexName);

  while (current && current.queryable !== true && Date.now() < deadline) {
    await sleep(pollMs);
    current = await loadIndex(collection, indexName);
  }

  return current;
};

const run = async () => {
  loadLocalEnv();

  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is missing. Set it in env or .env.local before running."
    );
  }

  const dbName = String(process.env.MONGO_DB_NAME || DEFAULT_DB_NAME);
  const collectionName = String(
    args.collection || process.env.MONGO_PRODUCTS_COLLECTION || DEFAULT_COLLECTION_NAME
  );
  const indexName = String(
    args.name || process.env.MONGO_VECTOR_INDEX_NAME || DEFAULT_INDEX_NAME
  );
  const dimensions = toPositiveNumber(
    args.dimensions || process.env.MONGO_VECTOR_DIMENSIONS || DEFAULT_DIMENSIONS,
    "dimensions"
  );
  const timeoutMs = toPositiveNumber(
    args.timeoutMs || DEFAULT_TIMEOUT_MS,
    "timeoutMs"
  );
  const pollMs = toPositiveNumber(args.pollMs || DEFAULT_POLL_MS, "pollMs");

  const definition = buildDefinition(dimensions);
  const client = new MongoClient(uri);
  await client.connect();

  try {
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    const existing = await loadIndex(collection, indexName);
    let action = "exists";

    if (existing) {
      if (args.update) {
        await collection.updateSearchIndex(indexName, definition);
        action = "updated";
      }
    } else {
      await collection.createSearchIndex({
        name: indexName,
        type: "vectorSearch",
        definition,
      });
      action = "created";
    }

    const index = args.wait
      ? await waitForQueryable(collection, indexName, timeoutMs, pollMs)
      : await loadIndex(collection, indexName);

    console.log(
      JSON.stringify(
        {
          ok: true,
          action,
          database: dbName,
          collection: collectionName,
          indexName,
          waitedForQueryable: args.wait,
          timeoutMs: args.wait ? timeoutMs : null,
          index: summarizeIndex(index),
          definition,
          note:
            index?.queryable === true
              ? "Index is queryable."
              : args.wait
              ? "Index exists, but Atlas did not report it as queryable before timeout."
              : "Index create/update requested without waiting for queryable status.",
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
  console.error("init-product-search-index failed");
  console.error(error);
  process.exit(1);
});
