import fs from "fs";
import path from "path";

export const mergeAllMergedFiles = (outputName = "final_output.json") => {
  const dir = process.cwd();

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith("_merged.json"));

  if (files.length === 0) {
    console.error(`No files ending in "_merged.json" found in ${dir}`);
    process.exit(1);
  }

  const all = [];
  for (const file of files) {
    try {
      const arr = JSON.parse(fs.readFileSync(path.join(dir, file), "utf-8"));
      if (Array.isArray(arr)) {
        all.push(...arr);
      } else {
        console.warn(`Skipping non-array JSON: ${file}`);
      }
    } catch (e) {
      console.warn(`Skipping unreadable file: ${file}`);
    }
  }

  fs.writeFileSync(outputName, JSON.stringify(all, null, 2), "utf-8");
  console.log(`Merged ${all.length} items into ${outputName}`);
};

mergeAllMergedFiles();