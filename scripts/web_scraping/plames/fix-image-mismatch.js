
import fs from "node:fs";

const inputFile = "./unique-by-title-color.json"; // change if needed

const raw = fs.readFileSync(inputFile, "utf8");
const data = JSON.parse(raw);

// Extract handle ONLY from url
function getHandleFromUrl(item) {
  const url = item.url ?? "";
  if (!url) return "";

  // Try standard Shopify pattern
  const match = url.match(/\/products\/([^/?#]+)/);
  if (match?.[1]) return match[1];

  // Fallback: parse last path segment
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] ?? "";
  } catch {
    return "";
  }
}

function lastToken(handle) {
  if (!handle) return "";
  const parts = handle.split("-").filter(Boolean);
  return (parts[parts.length - 1] ?? "").toLowerCase();
}

function colorToken(item) {
  return (item.option1_value ?? "").toLowerCase().trim();
}

const valid = [];
const invalid = [];

for (const item of data) {
  const handle = getHandleFromUrl(item);
  const expected = lastToken(handle);
  const color = colorToken(item);

  // If we can't confidently check, treat as invalid for cleanup safety
  if (!handle || !expected || !color) {
    invalid.push({
      ...item,
      _reason: "Missing url handle or option1_value",
      _handle: handle,
      _expected: expected,
      _color: color,
    });
    continue;
  }

  if (expected !== color) {
    invalid.push({
      ...item,
      _reason: "option1_value mismatch vs url handle last token",
      _handle: handle,
      _expected: expected,
      _color: color,
    });
  } else {
    valid.push(item);
  }
}

// Write outputs
fs.writeFileSync("image-valid.json", JSON.stringify(valid, null, 2), "utf8");
fs.writeFileSync("image-invalid.json", JSON.stringify(invalid, null, 2), "utf8");

const summary = {
  rule: "option1_value.lowercase === last token of url handle",
  original: data.length,
  valid: valid.length,
  invalid: invalid.length,
  removed: invalid.length,
};

fs.writeFileSync("image-filter-summary.json", JSON.stringify(summary, null, 2), "utf8");

console.log(summary);
